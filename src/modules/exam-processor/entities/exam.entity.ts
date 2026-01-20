import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity('exams')
@Index(['metadata'])
export class ExamEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ type: 'jsonb' })
  metadata: {
    type: 'ENEM' | 'CONCURSO' | 'VESTIBULAR' | 'OUTROS';
    year: number;
    edition?: string;
    discipline?: string;
    institution?: string;
    applicationDate?: string;
    totalQuestions: number;
  };

  @Column({ type: 'jsonb' })
  questions: Array<{
    number: number;
    statement: string;
    alternatives: Array<{
      letter: 'A' | 'B' | 'C' | 'D' | 'E';
      text: string;
      images?: any[];
    }>;
    correctAnswer: 'A' | 'B' | 'C' | 'D' | 'E';
    images?: any[];
    graphs?: any[];
    tables?: any[];
    discipline?: string;
    topic?: string;
    difficulty?: 'FACIL' | 'MEDIO' | 'DIFICIL';
    skills?: string[];
  }>;

  @Column({ type: 'text', nullable: true })
  rawAnswerKey?: string;

  @Column({ type: 'timestamp' })
  processingDate: Date;

  @Column({ type: 'varchar', length: 50 })
  version: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  originalExamFileName?: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  originalAnswerKeyFileName?: string;

  @Column({
    type: 'enum',
    enum: ['PROCESSING', 'PROCESSED', 'ERROR'],
    default: 'PROCESSED',
  })
  status: 'PROCESSING' | 'PROCESSED' | 'ERROR';

  @Column({ type: 'text', nullable: true })
  errorMessage?: string;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
