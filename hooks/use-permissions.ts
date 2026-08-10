import * as SecureStore from 'expo-secure-store';
import { useCallback, useEffect, useState } from 'react';

export type PermissionType = 'all' | 'added' | 'owned' | 'both' | 'none' | string;
export type PermissionsMap = Record<string, PermissionType>;

interface UsePermissionsResult {
    permissions: PermissionsMap;
    roles: string[];
    loading: boolean;
    /** Vérifie si l'utilisateur a la permission (peu importe le type) */
    can: (permission: string) => boolean;
    /** Vérifie si l'utilisateur a la permission avec un type précis */
    canWithType: (permission: string, type: PermissionType) => boolean;
    /** Vérifie si l'utilisateur a l'un des rôles donnés */
    hasRole: (...roleNames: string[]) => boolean;
    /** Admin / DG / DGA — accès complet à toutes les fonctionnalités */
    isAdmin: () => boolean;
    isClient: () => boolean;
    /** Employés et Stagiaires uniquement (pas les apporteurs) */
    isEmployee: () => boolean;
    /** Employés + Stagiaires (profil opérationnel classique) */
    isOperational: () => boolean;
    /** Apporteurs d'affaires (restrictions spécifiques) */
    isApporteur: () => boolean;
    /** Recharge les permissions depuis SecureStore */
    refresh: () => Promise<void>;
}

export function usePermissions(): UsePermissionsResult {
    const [permissions, setPermissions] = useState<PermissionsMap>({});
    const [roles, setRoles] = useState<string[]>([]);
    const [loading, setLoading] = useState(true);

    const load = useCallback(async () => {
        try {
            const [permsRaw, userRaw] = await Promise.all([
                SecureStore.getItemAsync('user_permissions'),
                SecureStore.getItemAsync('user_data'),
            ]);
            const perms: PermissionsMap = permsRaw ? JSON.parse(permsRaw) : {};
            const user = userRaw ? JSON.parse(userRaw) : {};
            setPermissions(perms);
            // Support both stored formats: array of strings or first role string
            const userRoles: string[] = Array.isArray(user.roles)
                ? user.roles
                : user.role
                ? [user.role]
                : [];
            setRoles(userRoles);
        } catch {
            setPermissions({});
            setRoles([]);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    /**
     * can('view_clients') → true si la permission existe avec n'importe quel type (sauf 'none')
     */
    const can = useCallback(
        (permission: string): boolean => {
            const t = permissions[permission];
            return !!t && t !== 'none';
        },
        [permissions]
    );

    /**
     * canWithType('view_clients', 'all') → true uniquement si type === 'all'
     */
    const canWithType = useCallback(
        (permission: string, type: PermissionType): boolean => {
            return permissions[permission] === type;
        },
        [permissions]
    );

    const hasRole = useCallback(
        (...roleNames: string[]): boolean => {
            return roleNames.some((r) => roles.includes(r));
        },
        [roles]
    );

    /**
     * Direction = Admin strict + DG + DGA.
     * Ont un accès complet à toutes les fonctionnalités.
     */
    const isAdmin = useCallback(
        () => hasRole('admin', 'super_admin', 'dg-dck', 'dga-dck'),
        [hasRole]
    );

    const isClient = useCallback(() => hasRole('client'), [hasRole]);

    /**
     * Employés et Stagiaires uniquement (sans apporteurs).
     * Peuvent voir tous les modules mais ne peuvent pas valider les opérations.
     */
    const isEmployee = useCallback(
        () => hasRole('employee', 'Manager', 'employee-stagiaires', 'stagiaires-it'),
        [hasRole]
    );

    /**
     * Même chose qu'isEmployee (alias sémantique clair).
     */
    const isOperational = useCallback(
        () => hasRole('employee', 'Manager', 'employee-stagiaires', 'stagiaires-it'),
        [hasRole]
    );

    /**
     * Apporteurs d'affaires — accès restreint selon permissions explicites.
     */
    const isApporteur = useCallback(
        () => hasRole('apporteurs'),
        [hasRole]
    );

    return {
        permissions,
        roles,
        loading,
        can,
        canWithType,
        hasRole,
        isAdmin,
        isClient,
        isEmployee,
        isOperational,
        isApporteur,
        refresh: load,
    };
}
