import { Injectable, Logger } from '@nestjs/common';
import { OpenAI } from 'openai';
import { createObjectCsvWriter } from 'csv-writer';
import * as fs from 'fs';
import * as path from 'path';

interface EmbeddingRecord {
  name_id: string;
  personal_persona_embedding: string;
  desired_userprofile_embedding: string;
  personal_persona_text: string;
  desired_userprofile_text: string;
}

@Injectable()
export class EmbeddingService {
  private readonly logger = new Logger(EmbeddingService.name);
  private openai: OpenAI;
  private readonly embeddingModel = 'text-embedding-3-small';
  private readonly embeddingDimension = 1536;

  constructor() {
    this.openai = new OpenAI({
      apiKey: process.env.OPENAI_API_KEY || '',
    });
  }

  async generateEmbedding(text: string): Promise<number[]> {
    try {
      const response = await this.openai.embeddings.create({
        model: this.embeddingModel,
        input: text,
        encoding_format: 'float',
      });

      return response.data[0].embedding;
    } catch (error) {
      this.logger.error('Error generating embedding:', error);
      throw new Error(`Failed to generate embedding: ${error.message}`);
    }
  }

  async processCSVAndGenerateEmbeddings(
    inputCsvPath: string,
    outputCsvPath: string,
  ): Promise<void> {
    try {
      this.logger.log('Starting embedding generation process...');

      const records = await this.parseInputCSV(inputCsvPath);
      this.logger.log(`Found ${records.length} records to process`);

      const csvWriter = createObjectCsvWriter({
        path: outputCsvPath,
        header: [
          { id: 'name_id', title: 'name_id' },
          {
            id: 'personal_persona_embedding',
            title: 'personal_persona_embedding',
          },
          {
            id: 'desired_userprofile_embedding',
            title: 'desired_userprofile_embedding',
          },
          { id: 'personal_persona_text', title: 'personal_persona_text' },
          { id: 'desired_userprofile_text', title: 'desired_userprofile_text' },
        ],
      });

      const embeddingRecords: EmbeddingRecord[] = [];

      for (let i = 0; i < 5; i++) {
        const record = records[i];
        this.logger.log(
          `Processing record ${i + 1}/${records.length}: ${record.name_id}`,
        );

        try {
          const [personalEmbedding, desiredEmbedding] = await Promise.all([
            this.generateEmbedding(record.Personal_persona),
            this.generateEmbedding(record.Desired_UserProfile),
          ]);

          const embeddingRecord: EmbeddingRecord = {
            name_id: record.name_id,
            personal_persona_embedding: JSON.stringify(personalEmbedding),
            desired_userprofile_embedding: JSON.stringify(desiredEmbedding),
            personal_persona_text: record.Personal_persona,
            desired_userprofile_text: record.Desired_UserProfile,
          };

          embeddingRecords.push(embeddingRecord);

          console.log(embeddingRecords.length, records.length);

          if (embeddingRecords.length >= 1 || i === records.length - 1) {
            await csvWriter.writeRecords(embeddingRecords);
            this.logger.log(
              `Written ${embeddingRecords.length} records to CSV`,
            );
            embeddingRecords.length = 0;
          }

          if (i % 45 === 0 && i > 0) {
            this.logger.log('Waiting 60 seconds to respect rate limits...');
            await this.delay(60000);
          } else {
            await this.delay(200);
          }
        } catch (error) {
          this.logger.error(
            `Failed to process record ${record.name_id}:`,
            error,
          );
        }
      }

      this.logger.log('Embedding generation completed successfully');
      this.logger.log(`Output saved to: ${outputCsvPath}`);
    } catch (error) {
      this.logger.error('Error in embedding generation process:', error);
      throw error;
    }
  }

  private async parseInputCSV(filePath: string): Promise<any[]> {
    return new Promise((resolve, reject) => {
      const records: any[] = [];
      let headers: string[] = [];

      if (!fs.existsSync(filePath)) {
        throw new Error(`Input CSV file not found: ${filePath}`);
      }

      const fileContent = fs.readFileSync(filePath, 'utf-8');
      const lines = fileContent.split('\n').filter((line) => line.trim());

      headers = lines[0].split(',').map((header) => header.trim());

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i];
        if (!line.trim()) continue;

        const values = this.parseCSVLine(line);
        const record = {};

        headers.forEach((header, index) => {
          record[header] = values[index] ? values[index].trim() : '';
        });

        records.push(record);
      }

      resolve(records);
    });
  }

  private parseCSVLine(line: string): string[] {
    const values: string[] = [];
    let current: string = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {
      const char = line[i];

      if (char === '"') {
        inQuotes = !inQuotes;
      } else if (char === ',' && !inQuotes) {
        values.push(current);
        current = '';
      } else {
        current += char;
      }
    }

    values.push(current);
    return values;
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  calculateSimilarity(embedding1: number[], embedding2: number[]): number {
    if (embedding1.length !== embedding2.length) {
      throw new Error('Embeddings must have the same length');
    }

    let dotProduct = 0;
    let norm1 = 0;
    let norm2 = 0;

    for (let i = 0; i < embedding1.length; i++) {
      dotProduct += embedding1[i] * embedding2[i];
      norm1 += embedding1[i] * embedding1[i];
      norm2 += embedding2[i] * embedding2[i];
    }

    norm1 = Math.sqrt(norm1);
    norm2 = Math.sqrt(norm2);

    return dotProduct / (norm1 * norm2);
  }
}
