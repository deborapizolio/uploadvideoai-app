import { useEffect, useState } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { api } from '@/lib/axios';

interface Prompt {
    id: string;
    title: string;
    template: string;
}

interface PromptSelectProps {
    onPromptSelected: (template: string) => void
}
//Carregar prompts do backend => Varias formas de fazer inclusive instalando bibliotecas como react query
//mas vamos fazer de maneira nativa
export function PromptSelect(props: PromptSelectProps) {
    //Carregar prompts do backend => Varias formas de fazer inclusive instalando bibliotecas como react query
    //mas vamos fazer de maneira nativa

    const [prompts, setPrompts] = useState<Prompt[] | null>(null);

    //permite disparar uma funcao qd alguma informacao mudar => qd a variavel dentro da array
    useEffect(() => {
        api.get('/prompts').then(response => {
            setPrompts(response.data);
        });
    }, []); // se nao passar nada p/ array o que colocar dentro do useEffect sera disparado so uma vez

    function handlePromptSelected(promptId: string) {
        const selectedPrompt = prompts?.find(prompt => prompt.id === promptId)

        if (!selectedPrompt) {
            return
        }

        props.onPromptSelected(selectedPrompt.template)
        
    }

    return (
        <Select onValueChange={handlePromptSelected}>
            <SelectTrigger>
                <SelectValue placeholder='Selecione um prompt...' />
            </SelectTrigger>
            <SelectContent>
                {prompts?.map(prompt => {
                    return (
                        <SelectItem key={prompt.id} value={prompt.id}>
                        {prompt.title}
                        </SelectItem>
                    )
                })}
            </SelectContent>
        </Select>
    );
}
