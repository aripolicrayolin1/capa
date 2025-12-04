
'use client';

import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { Bot, User, Send, Loader2, Sparkles } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import * as z from 'zod';
import { getQueryAnswer } from '@/ai/flows/query-assistant-flow';
import type { QueryInput } from '@/lib/types';
import { Avatar, AvatarFallback } from '../ui/avatar';
import { ScrollArea } from '../ui/scroll-area';

const formSchema = z.object({
  query: z.string().min(1, 'Please enter a question.'),
});

type Message = {
  id: string;
  role: 'user' | 'assistant';
  text: string;
};

export function QueryAssistant() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [isThinking, setIsThinking] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: { query: '' },
  });

  useEffect(() => {
    // Scroll to bottom when new messages are added
    if (scrollAreaRef.current) {
        const viewport = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
        if (viewport) {
            viewport.scrollTop = viewport.scrollHeight;
        }
    }
  }, [messages]);

  const onSubmit = async (data: z.infer<typeof formSchema>) => {
    const userMessage: Message = { id: `user_${Date.now()}`, role: 'user', text: data.query };
    setMessages(prev => [...prev, userMessage]);
    form.reset();
    setIsThinking(true);

    try {
      const result = await getQueryAnswer({ query: data.query });
      const assistantMessage: Message = { id: `assistant_${Date.now()}`, role: 'assistant', text: result.answer };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error getting answer from AI:', error);
      const errorMessage: Message = { id: `assistant_${Date.now()}`, role: 'assistant', text: 'Lo siento, tuve un problema al procesar tu solicitud. Por favor, intenta de nuevo.' };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsThinking(false);
    }
  };

  return (
    <>
      <Button
        className="fixed bottom-6 right-6 h-16 w-16 rounded-full shadow-lg z-50"
        size="icon"
        onClick={() => setIsOpen(true)}
      >
        <Bot className="h-8 w-8" />
      </Button>
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="w-full sm:max-w-md p-0 flex flex-col">
          <SheetHeader className="p-6 pb-4 border-b">
            <SheetTitle className="flex items-center gap-2">
                <Sparkles className="text-primary"/>
                Asistente de Consultas
            </SheetTitle>
            <SheetDescription>
              Haz una pregunta en lenguaje natural sobre un residente.
            </SheetDescription>
          </SheetHeader>
          <ScrollArea className="flex-1" ref={scrollAreaRef}>
             <div className="p-6 space-y-6">
                {messages.length === 0 && (
                    <div className="text-center text-sm text-muted-foreground pt-12">
                        <p>Ejemplos:</p>
                        <p className="italic mt-2">"¿Cuáles son las alergias de Carlos Santana?"</p>
                        <p className="italic">"Muéstrame los medicamentos de Elena Rodriguez"</p>
                    </div>
                )}
                {messages.map(message => (
                    <div key={message.id} className={`flex items-start gap-3 ${message.role === 'user' ? 'justify-end' : ''}`}>
                        {message.role === 'assistant' && (
                            <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                                <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                            </Avatar>
                        )}
                        <div className={`rounded-lg p-3 max-w-xs text-sm ${
                            message.role === 'user'
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted'
                        }`}>
                            {message.text}
                        </div>
                         {message.role === 'user' && (
                            <Avatar className="h-8 w-8">
                                <AvatarFallback><User className="h-5 w-5"/></AvatarFallback>
                            </Avatar>
                        )}
                    </div>
                ))}
                 {isThinking && (
                    <div className="flex items-start gap-3">
                        <Avatar className="h-8 w-8 bg-primary text-primary-foreground">
                            <AvatarFallback><Bot className="h-5 w-5"/></AvatarFallback>
                        </Avatar>
                        <div className="rounded-lg p-3 bg-muted flex items-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin"/>
                            <span className="text-sm italic text-muted-foreground">Pensando...</span>
                        </div>
                    </div>
                 )}
            </div>
          </ScrollArea>
          <div className="p-4 border-t">
            <form onSubmit={form.handleSubmit(onSubmit)} className="flex items-center gap-2">
              <Input
                {...form.register('query')}
                placeholder="Pregunta algo..."
                autoComplete="off"
                disabled={isThinking}
              />
              <Button type="submit" size="icon" disabled={isThinking}>
                <Send className="h-4 w-4" />
              </Button>
            </form>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
