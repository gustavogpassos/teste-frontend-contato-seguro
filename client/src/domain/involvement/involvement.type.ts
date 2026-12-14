import type { Person } from '@domain/person/person.type';

export type InvolvementType = 'whistleblower' | 'witness' | 'victim' | 'denounced';

export type Involvement = {
    id: number;
    type: InvolvementType;
    record_id: number;
    person_id: number;
    created_at: string;
    updated_at: string | null;
    deleted_at: string | null;
    // null when the person was deleted through the API: the involvement stays listed.
    person: Person | null;
};

export const TYPE_LABELS = {
    whistleblower: 'Relatante',
    witness: 'Testemunha',
    victim: 'Vítima',
    denounced: 'Denunciado',
};
