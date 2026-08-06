// RAG chat interface (Round 3 — placeholder for now).

import { Sparkles } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

export default function ChatPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-6 md:p-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">智能问答</h1>
        <p className="text-sm text-muted-foreground mt-1">
          基于知识库文档的 RAG 问答助手
        </p>
      </div>

      <Card>
        <CardContent className="py-16 text-center space-y-3">
          <Sparkles className="mx-auto h-10 w-10 text-muted-foreground/50" />
          <p className="font-medium">Round 3 上线</p>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            智能问答功能将在 Round 3 实现。届时会接入文档解析、向量检索、引用源高亮等能力。
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
