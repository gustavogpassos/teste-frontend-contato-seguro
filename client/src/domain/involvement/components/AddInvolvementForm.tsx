import { useEffect, useState } from 'react';

import { App, Button, Form, Select } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import type { Service } from '@domain/@shared/service.type';
import { listPeople } from '@domain/person/api/list-people.service';
import type { Person } from '@domain/person/person.type';

import { createInvolvement } from '../api/create-involvement.service';
import { type InvolvementType, TYPE_LABELS } from '../involvement.type';

type Values = {
    person_id: number;
    type: InvolvementType;
};

type Props = {
    recordId: number;
    linkedPersonIds: number[];
    onAdded: () => void;
};

const TYPE_OPTIONS = [
    { value: 'whistleblower', label: TYPE_LABELS.whistleblower },
    { value: 'witness', label: TYPE_LABELS.witness },
    { value: 'victim', label: TYPE_LABELS.victim },
    { value: 'denounced', label: TYPE_LABELS.denounced },
];

// Fallback only: people already linked are disabled in the select before submitting.
function makeMessage(response: Service.ServerException) {
    if (response.statusCode === 409) return 'Esta pessoa já está vinculada a este relato.';

    return null;
}

export function AddInvolvementForm({ recordId, linkedPersonIds, onAdded }: Props) {
    const [people, setPeople] = useState<Person[]>([]);
    const [isSending, setIsSending] = useState(false);

    const app = App.useApp();

    async function fetchPeople() {
        const response = await listPeople();

        if (hasServiceError(response)) {
            handleServiceError(app, response);
            return;
        }

        setPeople(response.data.people);
    }

    // Load the people only once, when the form appears.
    useEffect(() => {
        fetchPeople();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    async function handleSubmit(values: Values) {
        setIsSending(true);

        const response = await createInvolvement(recordId, values);

        setIsSending(false);

        if (hasServiceError(response)) {
            handleServiceError(app, response, makeMessage);
            return;
        }

        onAdded();
    }

    const personOptions: { value: number; label: string; disabled: boolean }[] = [];

    for (const person of people) {
        personOptions.push({
            value: person.id,
            label: person.name + ' - ' + person.cpf,
            // The backend allows a person only once per record.
            disabled: linkedPersonIds.includes(person.id),
        });
    }

    return (
        <Form layout="inline" onFinish={handleSubmit} style={{ marginBottom: 16 }}>
            <Form.Item
                name="person_id"
                rules={[{ required: true, message: 'Escolha uma pessoa.' }]}
            >
                <Select
                    showSearch
                    optionFilterProp="label"
                    placeholder="Pessoa"
                    options={personOptions}
                    style={{ width: 280 }}
                />
            </Form.Item>

            <Form.Item
                name="type"
                rules={[{ required: true, message: 'Escolha um tipo.' }]}
            >
                <Select placeholder="Tipo" options={TYPE_OPTIONS} style={{ width: 160 }} />
            </Form.Item>

            <Button type="primary" htmlType="submit" loading={isSending}>
                Adicionar
            </Button>
        </Form>
    );
}
