import { useEffect, useState } from 'react';

import { App, Drawer, type TableColumnsType, Tag } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import { Show } from '@domain/@shared/Show';
import { Table } from '@domain/@shared/Table';
import type { Record } from '@domain/record/record.type';

import { listInvolvements } from '../api/list-involvements.service';
import { type Involvement, type InvolvementType, TYPE_LABELS } from '../involvement.type';
import { AddInvolvementForm } from './AddInvolvementForm';

const TYPE_COLORS = {
    whistleblower: 'blue',
    witness: 'purple',
    victim: 'gold',
    denounced: 'red',
};

function renderType(type: InvolvementType) {
    return <Tag color={TYPE_COLORS[type]}>{TYPE_LABELS[type]}</Tag>;
}

// The person can be missing when it was deleted through the API.
function renderPersonName(name: string | undefined) {
    if (name === undefined) return 'Pessoa removida';

    return name;
}

const COLUMNS: TableColumnsType<Involvement> = [
    {
        title: 'Tipo',
        dataIndex: 'type',
        render: renderType,
    },
    {
        title: 'Nome',
        dataIndex: ['person', 'name'],
        render: renderPersonName,
    },
    {
        title: 'CPF',
        dataIndex: ['person', 'cpf'],
    },
    {
        title: 'E-mail',
        dataIndex: ['person', 'email'],
    },
];

type Props = {
    record: Record.Model;
    onClose: () => void;
};

export function InvolvementsDrawer({ record, onClose }: Props) {
    const [involvements, setInvolvements] = useState<Involvement[]>([]);
    const [isAnonymous, setIsAnonymous] = useState(true);
    const [isLoading, setIsLoading] = useState(true);

    const app = App.useApp();

    async function fetchInvolvements() {
        setIsLoading(true);

        const response = await listInvolvements(record.id);

        setIsLoading(false);

        if (hasServiceError(response)) {
            handleServiceError(app, response);
            return;
        }

        setInvolvements(response.data.involvements);
        setIsAnonymous(response.data.is_anonymous);
    }

    // Load the involvements only once, when the drawer opens.
    useEffect(() => {
        fetchInvolvements();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Anonymity always comes from the backend, never computed here.
    let anonymityTag = <Tag color="green">Identificado</Tag>;

    if (isAnonymous) {
        anonymityTag = <Tag color="orange">Anônimo</Tag>;
    }

    const linkedPersonIds: number[] = [];
    for (const involvement of involvements) {
        linkedPersonIds.push(involvement.person_id);
    }

    return (
        <Drawer open title={record.title} width={720} onClose={onClose}>
            {/* Hidden while loading, so after each link the form comes back empty. */}
            <Show when={!isLoading}>
                <p>{anonymityTag}</p>

                <AddInvolvementForm
                    recordId={record.id}
                    linkedPersonIds={linkedPersonIds}
                    onAdded={fetchInvolvements}
                />
            </Show>

            <Table
                columns={COLUMNS}
                dataSource={involvements}
                loading={isLoading}
            />
        </Drawer>
    );
}
