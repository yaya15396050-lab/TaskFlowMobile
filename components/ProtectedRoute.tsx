import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { usePermissions } from '@/hooks/use-permissions';

interface ProtectedRouteProps {
    children: React.ReactNode;
    /** Nom d'une permission requise (ex: 'view_clients'). Si absent, vérifie seulement l'authentification. */
    permission?: string;
    /** Nom d'un ou plusieurs rôles requis (ex: 'admin'). Accordé si au moins un correspond. */
    roles?: string[];
    /** Route de redirection en cas d'accès refusé (défaut: '/(tabs)') */
    redirectTo?: string;
}

/**
 * HOC de protection des routes mobiles basé sur les permissions / rôles.
 *
 * Usage:
 * ```tsx
 * <ProtectedRoute permission="view_employees">
 *   <EmployeeListScreen />
 * </ProtectedRoute>
 * ```
 */
export function ProtectedRoute({
    children,
    permission,
    roles,
    redirectTo = '/(tabs)',
}: ProtectedRouteProps) {
    const { can, hasRole, isAdmin, loading } = usePermissions();

    if (loading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#0A0A0A' }}>
                <ActivityIndicator size="large" color="#FFCC00" />
            </View>
        );
    }

    // Les admins passent toujours
    if (isAdmin()) {
        return <>{children}</>;
    }

    // Vérification des rôles
    if (roles && roles.length > 0) {
        if (!hasRole(...roles)) {
            return <Redirect href={redirectTo as any} />;
        }
    }

    // Vérification de la permission
    if (permission && !can(permission)) {
        return <Redirect href={redirectTo as any} />;
    }

    return <>{children}</>;
}
