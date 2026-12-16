export interface PostgresLikeError {
    code?: string | null;
    message?: string | null;
}

const PG_ERROR_MESSAGES: Record<string, string> = {
    '42501': 'No tienes permiso',
    P0002: 'No encontrado',
    '23502': 'Faltan datos obligatorios',
    '23505': 'Este lead ya tiene un caso',
    '22023': 'Acción no válida en este estado',
    '23514': 'Datos no válidos',
    AL001: 'Asigna un abogado al lead antes de abrir el caso',
};

/**
 * Maps Postgres / Supabase RPC error codes to concise Spanish user messages.
 */
export function mapPostgresError(
    error: PostgresLikeError | null | undefined,
    fallback = 'Error inesperado en la base de datos'
): string {
    if (!error) return fallback;
    const code = error.code ? String(error.code) : '';
    if (code && PG_ERROR_MESSAGES[code]) {
        return PG_ERROR_MESSAGES[code];
    }
    return error.message?.trim() || fallback;
}
