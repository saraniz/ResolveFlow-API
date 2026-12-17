import {
    Injectable,
    NotFoundException,
    ForbiddenException,
    ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { AddMemberDto } from './dto/add-member.dto.js';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto.js';
import { MembershipRole } from '@prisma/client';

// Roles that an ADMIN is allowed to assign to ordinary members. An ADMIN
// cannot grant or remove OWNER, and cannot manage another ADMIN.
const ADMIN_MANAGEABLE_ROLES: MembershipRole[] = [
    MembershipRole.SUPPORT_AGENT,
    MembershipRole.CUSTOMER,
];

interface MembershipRequest {
    user: { id: string };
    membership?: {
        id: string;
        userId: string;
        orgId: string;
        role: MembershipRole;
    };
}

@Injectable()
export class MembershipService {
    constructor(private readonly prisma: PrismaService) {}

    // List all members of an organization. The requester must belong to the
    // org (checked by OrganizationMembershipGuard before this runs).
    async listMembers(
        organizationId: string,
        requesterId: string,
    ) {
        // Verify the requester is a member of this organization.
        const requesterMembership = await this.prisma.membership.findFirst({
            where: { userId: requesterId, orgId: organizationId },
        });

        if (!requesterMembership) {
            throw new ForbiddenException(
                'You are not a member of this organization',
            );
        }

        // Return each member's basic user info and membership role. Password
        // hash is intentionally excluded via select.
        const memberships = await this.prisma.membership.findMany({
            where: { orgId: organizationId },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        platformRole: true,
                        isActive: true,
                    },
                },
            },
        });

        return memberships.map((membership) => ({
            membershipId: membership.id,
            role: membership.role,
            joinedAt: membership.joinedAt,
            user: membership.user,
        }));
    }

    // Add an existing user to an organization.
    async addMember(
        organizationId: string,
        requesterId: string,
        dto: AddMemberDto,
    ) {
        // 1. Verify the requester is an OWNER or ADMIN.
        const requesterMembership = await this.prisma.membership.findFirst({
            where: { userId: requesterId, orgId: organizationId },
        });

        if (
            !requesterMembership ||
            (requesterMembership.role !== MembershipRole.OWNER &&
                requesterMembership.role !== MembershipRole.ADMIN)
        ) {
            throw new ForbiddenException(
                'Only OWNER or ADMIN can add members',
            );
        }

        // 2. Never allow a client to assign PLATFORM_ADMIN through this endpoint.
        if (dto.role === MembershipRole.OWNER) {
            // Only an OWNER can grant the OWNER role.
            if (requesterMembership.role !== MembershipRole.OWNER) {
                throw new ForbiddenException(
                    'Only an OWNER can grant the OWNER role',
                );
            }
        }

        if (
            requesterMembership.role === MembershipRole.ADMIN &&
            !ADMIN_MANAGEABLE_ROLES.includes(dto.role)
        ) {
            throw new ForbiddenException(
                'ADMIN can only assign SUPPORT_AGENT or CUSTOMER roles',
            );
        }

        // 3. Find the target user by email.
        const targetUser = await this.prisma.user.findUnique({
            where: { email: dto.email },
        });

        if (!targetUser) {
            throw new NotFoundException('User not found');
        }

        // 4. Check that the target user isn't already a member.
        const existingMembership = await this.prisma.membership.findFirst({
            where: { userId: targetUser.id, orgId: organizationId },
        });

        if (existingMembership) {
            throw new ConflictException('User is already a member');
        }

        // 5. Create the Membership record.
        return this.prisma.membership.create({
            data: {
                userId: targetUser.id,
                orgId: organizationId,
                role: dto.role,
            },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        platformRole: true,
                        isActive: true,
                    },
                },
            },
        });
    }

    // Update a member's role within an organization.
    async updateMemberRole(
        organizationId: string,
        membershipId: string,
        requesterId: string,
        dto: UpdateMemberRoleDto,
    ) {
        // Find the requester's membership to check permissions.
        const requesterMembership = await this.prisma.membership.findFirst({
            where: { userId: requesterId, orgId: organizationId },
        });

        if (!requesterMembership) {
            throw new ForbiddenException(
                'You are not a member of this organization',
            );
        }

        // Find the target membership within this organization.
        const targetMembership = await this.prisma.membership.findFirst({
            where: { id: membershipId, orgId: organizationId },
        });

        if (!targetMembership) {
            throw new NotFoundException('Membership not found');
        }

        // Only an OWNER can grant or remove the OWNER role.
        if (
            dto.role === MembershipRole.OWNER ||
            targetMembership.role === MembershipRole.OWNER
        ) {
            if (requesterMembership.role !== MembershipRole.OWNER) {
                throw new ForbiddenException(
                    'Only an OWNER can grant or remove the OWNER role',
                );
            }
        }

        // An ADMIN cannot manage another ADMIN.
        if (
            requesterMembership.role === MembershipRole.ADMIN &&
            (targetMembership.role === MembershipRole.ADMIN ||
                dto.role === MembershipRole.ADMIN)
        ) {
            throw new ForbiddenException(
                'ADMIN cannot manage another ADMIN',
            );
        }

        // An ADMIN can only assign manageable roles.
        if (
            requesterMembership.role === MembershipRole.ADMIN &&
            !ADMIN_MANAGEABLE_ROLES.includes(dto.role)
        ) {
            throw new ForbiddenException(
                'ADMIN can only assign SUPPORT_AGENT or CUSTOMER roles',
            );
        }

        // Prevent demotion or removal of the last OWNER.
        if (targetMembership.role === MembershipRole.OWNER && dto.role !== MembershipRole.OWNER) {
            const ownerCount = await this.prisma.membership.count({
                where: {
                    orgId: organizationId,
                    role: MembershipRole.OWNER,
                },
            });

            if (ownerCount <= 1) {
                throw new ForbiddenException(
                    'Cannot demote the last OWNER',
                );
            }
        }

        // Update the role.
        return this.prisma.membership.update({
            where: { id: membershipId },
            data: { role: dto.role },
            include: {
                user: {
                    select: {
                        id: true,
                        fullName: true,
                        email: true,
                        platformRole: true,
                        isActive: true,
                    },
                },
            },
        });
    }

    // Remove a member from an organization. Deletes the membership, not the user.
    async removeMember(
        organizationId: string,
        membershipId: string,
        requesterId: string,
    ) {
        // Find the requester's membership to check permissions.
        const requesterMembership = await this.prisma.membership.findFirst({
            where: { userId: requesterId, orgId: organizationId },
        });

        if (!requesterMembership) {
            throw new ForbiddenException(
                'You are not a member of this organization',
            );
        }

        // Find the target membership within this organization.
        const targetMembership = await this.prisma.membership.findFirst({
            where: { id: membershipId, orgId: organizationId },
        });

        if (!targetMembership) {
            throw new NotFoundException('Membership not found');
        }

        // Self-removal: the requester is removing their own membership.
        const isSelfRemoval = requesterId === targetMembership.userId;

        // Prevent removal of the last OWNER.
        if (targetMembership.role === MembershipRole.OWNER) {
            const ownerCount = await this.prisma.membership.count({
                where: {
                    orgId: organizationId,
                    role: MembershipRole.OWNER,
                },
            });

            if (ownerCount <= 1) {
                throw new ForbiddenException(
                    'Cannot remove the last OWNER',
                );
            }
        }

        // Only an OWNER or ADMIN can remove another member. Self-removal is
        // allowed for any member (subject to last-owner protection above).
        if (!isSelfRemoval) {
            if (
                requesterMembership.role !== MembershipRole.OWNER &&
                requesterMembership.role !== MembershipRole.ADMIN
            ) {
                throw new ForbiddenException(
                    'Only OWNER or ADMIN can remove other members',
                );
            }
        }

        // Delete the membership record, not the user account.
        return this.prisma.membership.delete({
            where: { id: membershipId },
        });
    }
}
