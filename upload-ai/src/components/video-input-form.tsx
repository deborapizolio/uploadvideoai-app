import { FileVideo, Upload } from 'lucide-react';
import { Separator } from './ui/separator';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Button } from './ui/button';
import { ChangeEvent, FormEvent, useRef, useState } from 'react';
import { useMemo } from 'react';
import { getFFmpeg } from '@/lib/ffmpeg';
import { fetchFile } from '@ffmpeg/util';
import { api } from '@/lib/axios';

type Status = 'waiting' | 'converting' | 'uploading' | 'generating' | 'success';

const statusMessages = {
    converting: 'Convertendo...',
    uploading: 'Carregando...',
    generating: 'Transcrevendo...',
    success: 'Sucesso!!!'
};

interface VideoInputFormProps {
    onVideoUploaded: (id: string) => void
}

export function VideoInputForm(props: VideoInputFormProps) {
    //mudar o estado quando user selecionar video
    const [videoFile, setVideoFile] = useState<File | null>(null);

    const [status, setStatus] = useState<Status>('waiting');

    const promptInputRef = useRef<HTMLTextAreaElement>(null);

    //Preview do video, qd user seleciona video quero criar preview dele mudando o state
    function handleFileSelected(event: ChangeEvent<HTMLInputElement>) {
        const { files } = event.currentTarget;
        if (!files) {
            return;
        }
        //So pode selecionar 1 arquivo, mas o files sempre eh um array, pega o primeioro arquivo
        const selectedFile = files[0];
        setVideoFile(selectedFile);
    }

    async function convertVideoToAudio(video: File) {
        console.log('Çonvert started');

        const ffmpeg = await getFFmpeg();

        //writeFile serve p colocar um arquivo dentro do contexto do ffmpeg
        await ffmpeg.writeFile('input.mp4', await fetchFile(video));

        //ouvir eventos, usar caso estiver dando erro
        // ffmpeg.on('log', log => {
        //     console.log(log)
        // })

        ffmpeg.on('progress', progress => {
            console.log('Convert progress: ' + Math.round(progress.progress * 100));
        });

        await ffmpeg.exec(['-i', 'input.mp4', '-map', '0:a', '-b:a', '20k', '-acodec', 'libmp3lame', 'output.mp3']);

        const data = await ffmpeg.readFile('output.mp3');

        const audioFileBlob = new Blob([data], { type: 'audio/mpeg' });
        const audioFile = new File([audioFileBlob], 'audio.mp3', {
            type: 'audio/mpeg'
        });

        console.log('Convert finished');
        return audioFile;
    }

    async function handleUploadVideo(event: FormEvent<HTMLFormElement>) {
        event.preventDefault(); //evitar que HTML regarregue a tela qd submit formulario

        const prompt = promptInputRef.current?.value; //Ref faz acessar as propriedades do elemento na dom

        if (!videoFile) {
            return;
        }

        setStatus('converting');
        //converter video em audio. Se mandar p/ nosso backend fazer isso, pesado demais/ Para fazer isso de forma meljhor, converte pelo navegador do usuario => ffmpeg.wasm permite executar coisas na web
        const audioFile = await convertVideoToAudio(videoFile);

        //UPLOAD DO ARQUIVO BACKEND => FormData pq eh assim que a gnt pega no backend in routes.http
        const data = new FormData();
        data.append('file', audioFile);

        setStatus('uploading');
        //retornar ID do video
        const response = await api.post('/videos', data);
        const videoId = response.data.video.id;

        setStatus('generating');
        await api.post(`/videos/${videoId}/transcription`, {
            prompt
        });

        setStatus('success');

        props.onVideoUploaded(videoId)
    }
    //useMemo hook recebe funcao e um outro segundo parametro chamado array de dependencias [] que eh:
    //React reprocessa tudo qd a gnt altera um estado, array de dependencia evita que isso aconteca
    //nao quero que previreURL seja gerada do zero td vez q houver alteracao de estado
    //somente regarrega se a variavel videoFile mudar
    const previewURL = useMemo(() => {
        if (!videoFile) {
            return null;
        }
        //cria URL de pre vizualiacao de um arquivo
        return URL.createObjectURL(videoFile);
    }, [videoFile]);

    return (
        <form onSubmit={handleUploadVideo} className='space-y-6'>
            <label htmlFor='video' className='relative border flex rounded-md aspect-video cursor-pointer border-dashed text-sm flex-col gap-2 items-center justify-center text-muted-foreground hover:bg-primary/10'>
                {previewURL ? (
                    <video src={previewURL} controls={false} className='pointer-events-none absolute inset-0 w-full h-full object-cover' />
                ) : (
                    <>
                        <FileVideo className='w-4 h-4' />
                        Selecione um Video
                    </>
                )}
            </label>
            <input type='file' id='video' accept='video/mp4' className='sr-only' onChange={handleFileSelected} />
            <Separator />

            {/* Dois elementos dentro da div*/}
            <div className='space-y-2'>
                <Label htmlFor='transcription_prompt'>Prompt de transcricao</Label>
                <Textarea disabled={status !== 'waiting'} ref={promptInputRef} id='transcription_prompt' className='h-20 leading-relaxed resize-none' placeholder='Inclua palavras-chave mencionadas no video separadas por virgula (,)' />
            </div>

            <Button 
            data-success={status === 'success'}
            disabled={status !== 'waiting'} 
            type='submit' 
            className='w-full data-[success=true]:bg-emerald-900'>
                {status === 'waiting' ? (
                    <>
                        Carregar Video
                        <Upload className='w-4 h-4 ml-2' />
                    </>
                ) : (
                    statusMessages[status]
                )}
            </Button>
        </form>
    );
}
