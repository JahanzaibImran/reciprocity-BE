import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';

@Entity()
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column()
  email: string;

  @Column('text')
  selectedTraits: string; // JSON string of selected trait IDs

  @Column('text', { nullable: true })
  selfPersona: string; // JSON string of persona description

  @Column('text', { nullable: true })
  desiredMatch: string; // JSON string of desired match description

  @Column('simple-array', { nullable: true })
  selfEmbedding: number[]; // Vector embedding for self-persona

  @Column('simple-array', { nullable: true })
  desiredEmbedding: number[]; // Vector embedding for desired match
}