import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../entities/user.entity';
import { CsvLoaderService } from './csv-loader.service';
import { EmbeddingService } from '../embedding/embedding.service';
import { Persona, Trait, PersonaSelection } from '../models/persona.model';

interface SimilarUserResult {
  user: User;
  similarity: number;
}

@Injectable()
export class PersonaService {
  private traits: Trait[] = [];

  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private csvLoaderService: CsvLoaderService,
    private embeddingService: EmbeddingService,
  ) {
    this.csvLoaderService.loadPersonasFromCsv(
      '../../data/reciprocity_personas.csv',
    );
    this.traits = this.csvLoaderService.getTraitsFromPersonas();
  }

  getAllTraits(): Trait[] {
    return this.traits;
  }

  async generatePersona(
    selectedTraitIds: string[],
    isSelf: boolean = true,
  ): Promise<Persona> {
    const selectedTraits = this.traits.filter((trait) =>
      selectedTraitIds.includes(trait.id),
    );

    const summary = this.generateSummary(selectedTraits, isSelf);

    const embedding = await this.embeddingService.generateEmbedding(summary);

    return {
      traits: selectedTraits,
      summary,
      embedding,
    };
  }

  private generateSummary(traits: Trait[], isSelf: boolean): string {
    const traitNames = traits.map((t) => t.name);

    if (isSelf) {
      return `A professional who is ${traitNames.join(', ')}`;
    } else {
      return `Looking for someone with ${traitNames.join(', ')}`;
    }
  }

  async savePersonaSelection(
    userId: number,
    selection: PersonaSelection,
  ): Promise<User> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user) {
      throw new Error('User not found');
    }

    user.selectedTraits = JSON.stringify(selection.selectedTraitIds);

    if (selection.selfPersona) {
      user.selfPersona = JSON.stringify(selection.selfPersona);
      user.selfEmbedding = selection.selfPersona.embedding;
    }

    if (selection.desiredMatch) {
      user.desiredMatch = JSON.stringify(selection.desiredMatch);
      user.desiredEmbedding = selection.desiredMatch.embedding;
    }

    return this.userRepository.save(user);
  }

  async findSimilarUsers(userId: number, limit: number = 10): Promise<any[]> {
    const user = await this.userRepository.findOne({ where: { id: userId } });

    if (!user || !user.selfEmbedding || !user.desiredEmbedding) {
      throw new Error('User or embeddings not found');
    }

    const allUsers = await this.userRepository.find();
    const similarUsers: SimilarUserResult[] = []; 

    for (const otherUser of allUsers) {
      if (otherUser.id === userId || !otherUser.selfEmbedding) continue;

      const similarity = this.embeddingService.calculateSimilarity(
        user.desiredEmbedding,
        otherUser.selfEmbedding,
      );

      const reverseSimilarity = otherUser.desiredEmbedding
        ? this.embeddingService.calculateSimilarity(
            otherUser.desiredEmbedding,
            user.selfEmbedding,
          )
        : 0;

      const combinedSimilarity = (similarity + reverseSimilarity) / 2;

      similarUsers.push({
        user: otherUser,
        similarity: combinedSimilarity,
      });
    }

    return similarUsers
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit)
      .map((item) => ({
        id: item.user.id,
        name: item.user.name,
        email: item.user.email,
        similarity: item.similarity,
        selfPersona: JSON.parse(item.user.selfPersona || '{}'),
      }));
  }
}
