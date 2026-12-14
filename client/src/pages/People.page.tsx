import { useEffect, useState } from 'react';

import { App, Button, Row, type TableColumnsType, Typography } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import { Show } from '@domain/@shared/Show';
import { Table } from '@domain/@shared/Table';
import { listPeople } from '@domain/person/api/list-people.service';
import { CreatePersonModal } from '@domain/person/components/CreatePersonModal';
import type { Person } from '@domain/person/person.type';
import dayjs from 'dayjs';

function formatDate(value: string) {
    return dayjs(value).format('DD/MM/YYYY');
}

const COLUMNS: TableColumnsType<Person> = [
    {
        title: 'Nome',
        dataIndex: 'name',
    },
    {
        title: 'CPF',
        dataIndex: 'cpf',
    },
    {
        title: 'E-mail',
        dataIndex: 'email',
    },
    {
        title: 'Data de nascimento',
        dataIndex: 'birth_date',
        render: formatDate,
    },
];

export function People() {
    const [people, setPeople] = useState<Person[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);

    const app = App.useApp();

    async function fetchPeople() {
        setIsLoading(true);

        const response = await listPeople();

        setIsLoading(false);

        if (hasServiceError(response)) {
            handleServiceError(app, response);
            return;
        }

        setPeople(response.data.people);
    }

    // Load the list only once, when the page opens.
    useEffect(() => {
        fetchPeople();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    function openCreateModal() {
        setIsCreateModalOpen(true);
    }

    function closeCreateModal() {
        setIsCreateModalOpen(false);
    }

    function handlePersonCreated() {
        closeCreateModal();
        fetchPeople();
    }

    return (
        <main>
            <Row justify="space-between" align="middle">
                <Typography.Title level={3}>
                    Pessoas
                </Typography.Title>

                <Button type="primary" onClick={openCreateModal}>
                    Cadastrar
                </Button>
            </Row>

            <Table
                columns={COLUMNS}
                dataSource={people}
                loading={isLoading}
            />

            <Show when={isCreateModalOpen}>
                <CreatePersonModal
                    onClose={closeCreateModal}
                    onCreated={handlePersonCreated}
                />
            </Show>
        </main>
    );
}
