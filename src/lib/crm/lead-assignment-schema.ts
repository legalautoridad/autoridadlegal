import { z } from 'zod';

export const assignLeadSchema = z.object({
    leadId: z.string().uuid('Lead no válido.'),
    lawyerId: z.string().uuid('Abogado no válido.').nullable(),
});

export type AssignLeadInput = z.input<typeof assignLeadSchema>;
