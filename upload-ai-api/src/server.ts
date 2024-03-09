//All created by me
import fastify from 'fastify';
import { fastifyCors } from '@fastify/cors';
import { getAllPromptsRoute } from './routes/get-all-prompts';
import { uploadVideoRoute } from './routes/upload-video';
import { createTranscriptionRoute } from './routes/create-transcription';
import { generateAICompletionRoute } from './routes/generate-ai-completion';

const app = fastify();

//registrar quem pode ter acesso a esse back-end
// * significa todos, mas o certo seria origin: 'http://...' endereco onde esta hospedado no front end
app.register(fastifyCors, {
    origin: '*',
})
//criar rotas
app.register(getAllPromptsRoute);
app.register(uploadVideoRoute);
app.register(createTranscriptionRoute);
app.register(generateAICompletionRoute);

app.listen({
    port: 3333
}).then(() => {
    console.log('HTTP Server Running!');
});
