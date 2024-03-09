import { FastifyInstance } from 'fastify';
import { prisma } from '../lib/prisma';
import { fastifyMultipart } from '@fastify/multipart';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import { pipeline } from 'node:stream';
import { promisify } from 'node:util';

//streams para facilitar salvar o video
const pump = promisify(pipeline);

export async function uploadVideoRoute(app: FastifyInstance) {
    app.register(fastifyMultipart, {
        limits: {
            fileSize: 1_048_576 * 25 // 25mb
        }
    });
    //criar
    app.post('/videos', async (request, reply) => {
        const data = await request.file();

        if (!data) {
            return reply.status(400).send({ error: 'Missing file input.' });
        }

        //if data, get file extension using path from Node
        const extension = path.extname(data.filename);

        //only MP3 can be uploaded
        if (extension !== '.mp3') {
            return reply.status(400).send({ error: 'Invalid input type, please upload a MP3.' });
        }

        //avoid files to have the same name = they can have same names, but cant be saved with same names
        const fileBaseName = path.basename(data.filename, extension);
        const fileUploadName = `${fileBaseName}-${randomUUID()}${extension}`;

        //salvar o arquivo
        const uploadDestination = path.resolve(__dirname, '../../tmp', fileUploadName);

        //aguardar a pipeline do arquivo (forma de salvar e carregar video de forma mais optimizada )
        //data.file = recebe o upload do arquivo, fs.createWriteStream(data.filename) == escreve o arquivo , tudo aos poucos, conforme vai chegando
        await pump(data.file, fs.createWriteStream(uploadDestination));

        //criar registro na DB com o arquivo que foi criado
        const video = await prisma.video.create({
            data: {
                name: data.filename,
                path: uploadDestination
            }
        });
        return {
            video
        };
    });
}
