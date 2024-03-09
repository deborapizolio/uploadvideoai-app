import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';

export async function getAllPromptsRoute(app: FastifyInstance) {
    //rota para listar todos os prompts cadastrados
    app.get('/prompts', async () => {
        const prompts = await prisma.prompt.findMany();
        return prompts;
    });
}
