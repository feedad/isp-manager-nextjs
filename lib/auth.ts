import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/db";
import { account, session, user, verification } from "@/db/schema/auth";
import { auditLog } from "@/db/schema";

export const auth = betterAuth({
    database: drizzleAdapter(db, {
        provider: "pg",
        schema: {
            user: user,
            account: account,
            session: session,
            verification: verification,
        }
    }),
    emailAndPassword: {
        enabled: true,
        requireEmailVerification: false, // Can be enabled in production
    },
    session: {
        expiresIn: 60 * 60 * 24 * 7, // 7 days
        updateAge: 60 * 60 * 24, // 1 day
        cookieCache: {
            enabled: true,
            maxAge: 5 * 60, // 5 minutes
        }
    },
    advanced: {
        generateId: () => crypto.randomUUID(),
        crossSubDomainCookies: {
            enabled: false
        }
    },
    account: {
        accountLinking: {
            enabled: false
        }
    },
    // Custom hooks for audit logging
    hooks: {
        after: [
            {
                matcher(context) {
                    return context.path === "/sign-in" || context.path === "/sign-up" || context.path === "/sign-out";
                },
                handler: async (ctx) => {
                    // Log authentication events for audit trail
                    const user = ctx.context.user;
                    const action = ctx.path.includes('sign-in') ? 'login' :
                                 ctx.path.includes('sign-up') ? 'register' : 'logout';

                    if (user && action !== 'register') {
                        await db.insert(auditLog).values({
                            userId: user.id,
                            action: action,
                            entity: 'user',
                            entityId: user.id,
                            oldValues: null,
                            newValues: {
                                action,
                                timestamp: new Date(),
                                userAgent: ctx.context.request?.headers.get('user-agent'),
                                ipAddress: ctx.context.request?.headers.get('x-forwarded-for') ||
                                          ctx.context.request?.headers.get('x-real-ip')
                            },
                            ipAddress: ctx.context.request?.headers.get('x-forwarded-for') ||
                                       ctx.context.request?.headers.get('x-real-ip'),
                            userAgent: ctx.context.request?.headers.get('user-agent'),
                            createdAt: new Date()
                        });
                    }
                }
            }
        ]
    }
});