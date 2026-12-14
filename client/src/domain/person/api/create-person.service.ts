import { Request } from '@domain/@shared/request';
import type { Service } from '@domain/@shared/service.type';

import type { Person } from '../person.type';

type Body = {
    name: string;
    cpf: string;
    email: string;
    birth_date: string;
};

type Data = { person: Person };

type Response =
    | Service.DefaultResponse<Data>
    | Service.ExceptionResponse;

/**
 * @service
 * @route /people
 * @http POST
 */
export const createPerson = (
    body: Body
): Promise<Response> => Request.post('/people', body);
