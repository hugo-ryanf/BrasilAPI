import app from '@/app';
import { consultarPlaca } from '@/services/placa';

async function getPlaca(request, response) {
  const { placa } = request.query;
  const data = consultarPlaca(placa);
  return response.status(200).json(data);
}

export default app().get(getPlaca);
