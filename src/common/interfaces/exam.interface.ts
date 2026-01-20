export interface ExamMetadata {
  type: 'ENEM' | 'CONCURSO' | 'VESTIBULAR' | 'OUTROS';
  year: number;
  edition?: string; // "PPL", "Azul", "Branco", "Aplicação Regular"
  discipline?: string; // "Matemática", "Linguagens", "Ciências Humanas"
  institution?: string; // "INEP", "FGV", "CESPE"
  applicationDate?: string; // ISO 8601
  totalQuestions: number;
}

export interface Image {
  id: string;
  format: 'png' | 'jpeg' | 'webp';
  base64: string;
  width?: number;
  height?: number;
  description?: string; // Gerado pela IA
}

export interface Alternative {
  letter: 'A' | 'B' | 'C' | 'D' | 'E';
  text: string;
  images?: Image[];
}

export interface Question {
  number: number;
  statement: string; // Enunciado completo
  alternatives: Alternative[];
  correctAnswer: 'A' | 'B' | 'C' | 'D' | 'E';
  images?: Image[]; // Imagens do enunciado
  graphs?: Image[]; // Gráficos específicos
  tables?: Image[]; // Tabelas específicas
  discipline?: string;
  topic?: string; // Ex: "Trigonometria", "Interpretação de Texto"
  difficulty?: 'FACIL' | 'MEDIO' | 'DIFICIL'; // Estimativa da IA
  skills?: string[]; // Competências avaliadas (ex: ENEM)
}

export interface ExamOutput {
  metadata: ExamMetadata;
  questions: Question[];
  rawAnswerKey?: string; // Gabarito original para auditoria
  processingDate: string; // ISO 8601
  version: string; // Versão do processador
}
