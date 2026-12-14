import { Request } from '@domain/@shared/request';
import type { Service } from '@domain/@shared/service.type';

import type { Involvement, InvolvementType } from '../involvement.type';

type Body = {
    person_id: number;
    type: InvolvementType;
};

type Data = { involvement: Involvement };

type Response =
    | Service.DefaultResponse<Data>
    | Service.ExceptionResponse;

/**
 * @service
 * @route /records/{id}/involvements
 * @http POST
 */
export const createInvolvement = (
    recordId: number,
    body: Body
): Promise<Response> => Request.post(`/records/${recordId}/involvements`, body);
