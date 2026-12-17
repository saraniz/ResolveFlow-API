import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { UpdateProfileDto } from './dto/update.dto.js';
import { PlatformRole } from '@prisma/client';

@Injectable()
export class UsersService {

    constructor(
        private readonly prisma: PrismaService,
    ) {}

    async me(userId: string) {
        // Find the user by id from the JWT and return safe fields only.
        return this.prisma.user.findUnique({
            where: { id: userId },
            select: {
                id: true,
                fullName: true,
                email: true,
                platformRole: true,
                isActive: true,
            },
        });
    }

    async updateProfile(userId: string, dto: UpdateProfileDto) {
        // Build the update data object only from fields the client is allowed
        // to change. Currently only fullName. platformRole, isActive, id and
        // passwordHash are intentionally excluded so a client cannot escalate
        // privileges or deactivate/reactivate accounts.
        const data: {
            fullName?: string;
        } = {};

        if (dto.fullName !== undefined) {
            data.fullName = dto.fullName;
        }

        // Update the user record. Prisma returns the updated user.
        const user = await this.prisma.user.update({
            where: { id: userId },
            data,
            select: {
                id: true,
                fullName: true,
                email: true,
                platformRole: true,
                isActive: true,
            },
        });

        return user;
    }

}
