import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
    baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || "http://localhost:3000",
});

export const {
    signIn,
    signUp,
    signOut,
    useSession,
    getSession,
} = authClient;

// Enhanced session hook with role information
export function useAuthSession() {
    const { data: session, isPending, error } = useSession();

    return {
        session,
        user: session?.user,
        isLoading: isPending,
        error,
        isAuthenticated: !!session?.user,
        role: session?.user?.role as 'admin' | 'technician' | 'customer' | null,
        isAdmin: session?.user?.role === 'admin',
        isTechnician: session?.user?.role === 'technician',
        isCustomer: session?.user?.role === 'customer',
    };
}

// Server-side session utility
export async function getServerSession() {
    const session = await getSession();

    return {
        session,
        user: session?.user,
        isAuthenticated: !!session?.user,
        role: session?.user?.role as 'admin' | 'technician' | 'customer' | null,
        isAdmin: session?.user?.role === 'admin',
        isTechnician: session?.user?.role === 'technician',
        isCustomer: session?.user?.role === 'customer',
    };
}