import { useState } from 'react';

import { App, Button, Form, Input, Modal } from 'antd';

import { handleServiceError, hasServiceError } from '@domain/@shared/service.helper';
import type { Service } from '@domain/@shared/service.type';

import { createPerson } from '../api/create-person.service';

type Values = {
    name: string;
    cpf: string;
    email: string;
    birth_date: string;
};

type Props = {
    onClose: () => void;
    onCreated: () => void;
};

// The backend answers a duplicated CPF in English, so only that message is translated.
function makeMessage(response: Service.ServerException) {
    if (response.statusCode === 409) return 'Este CPF já está cadastrado.';

    return null;
}

export function CreatePersonModal({ onClose, onCreated }: Props) {
    const [isSending, setIsSending] = useState(false);

    const app = App.useApp();

    async function handleSubmit(values: Values) {
        setIsSending(true);

        const response = await createPerson(values);

        setIsSending(false);

        if (hasServiceError(response)) {
            handleServiceError(app, response, makeMessage);
            return;
        }

        onCreated();
    }

    return (
        <Modal open title="Cadastrar pessoa" footer={null} onCancel={onClose}>
            <Form layout="vertical" autoComplete="off" onFinish={handleSubmit}>
                <Form.Item
                    name="name"
                    label="Nome"
                    rules={[{ required: true, message: 'Por favor, digite um nome.' }]}
                >
                    <Input placeholder="Nome completo" />
                </Form.Item>

                <Form.Item
                    name="cpf"
                    label="CPF"
                    rules={[
                        { required: true, message: 'Por favor, digite um CPF.' },
                        { pattern: /^\d{11}$/, message: 'O CPF deve ter 11 números, sem pontuação.' },
                    ]}
                >
                    <Input placeholder="Somente números" maxLength={11} />
                </Form.Item>

                <Form.Item
                    name="email"
                    label="E-mail"
                    rules={[
                        { required: true, message: 'Por favor, digite um e-mail.' },
                        { type: 'email', message: 'Por favor, digite um e-mail válido.' },
                    ]}
                >
                    <Input placeholder="E-mail de contato" />
                </Form.Item>

                {/* The native date input already returns YYYY-MM-DD, the format the API expects. */}
                <Form.Item
                    name="birth_date"
                    label="Data de nascimento"
                    rules={[{ required: true, message: 'Por favor, informe a data de nascimento.' }]}
                >
                    <Input type="date" />
                </Form.Item>

                <Button type="primary" htmlType="submit" loading={isSending} block>
                    Cadastrar
                </Button>
            </Form>
        </Modal>
    );
}
