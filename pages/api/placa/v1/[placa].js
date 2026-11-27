import app from '@/app';
import { analisarPlaca } from '@/services/placa';

async function getPlaca(request, response) {
  const { placa } = request.query;
  const data = analisarPlaca(placa);
  return response.status(200).json(data);
}

export default app().get(getPlaca);
