import { FastifyInstance } from 'fastify';
import { createReadStream } from 'node:fs';
import { prisma } from '../lib/prisma';
import { z } from 'zod';
import { openai } from '../lib/openai';

export async function createTranscriptionRoute(app: FastifyInstance) {
    //rota para criar. sempre que for criar transcricao, sera de algum video q ja foi carregado previamente
    //id do video tem q vir no URL
    //post pq estamos criando a transcricao
    //p/ pegar o ID use req do festify
    app.post('/videos/:videoId/transcription', async req => {
        //const videoId = req.params.videoId => mudar pq tem que validar que a infomacao existe uszando ZOD
        const paramsSchema = z.object({
            videoId: z.string().uuid()
        });
        //parse vai validar se req.params esta seguindo o formato criado acima, se estiver seguindo, ele retorna o objecto.
        const { videoId } = paramsSchema.parse(req.params);

        const bodySchema = z.object({
            prompt: z.string()
        });
        const { prompt } = bodySchema.parse(req.body);

        //Fazer transcricao -> Precisa do arquivo de audio do video -> se nao achar throw error
        const video = await prisma.video.findUniqueOrThrow({
            where: {
                id: videoId
            }
        });

        //pegar caminho onde video foi salvo -> ler o caminho que vai dar e colocar na API que vai fazer a transcricao do video em texto
        //Usa Streams do node para ler aos poucos
        const videoPath = video.path;
        const audioReadStream = createReadStream(videoPath);

        //Testar a transcricao => 
        const response = await openai.audio.transcriptions.create({
            file: audioReadStream,
            model: 'whisper-1',
            language: 'pt',
            response_format: 'json',
            temperature: 0,
            prompt
        });

        const transcription = response.text;
        //Salvar texto dentro do DB
        await prisma.video.update({
            where: {
                id: videoId
            },
            data: {
                transcription
            }
        });

        return { transcription };
    });
}
