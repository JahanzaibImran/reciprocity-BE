import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as csv from 'csv-parse/sync';

@Injectable()
export class CsvLoaderService {
  private personas: any[] = [];

  loadPersonasFromCsv(filePath: string): any[] {
    const fileContent = fs.readFileSync(filePath, 'utf8');
    this.personas = csv.parse(fileContent, {
      columns: true,
      skip_empty_lines: true,
    });

    return this.personas;
  }

  getPersonas(): any[] {
    return this.personas;
  }

  getTraitsFromPersonas(): any[] {
    const traits = new Set<string>();

    this.personas.forEach((persona) => {
      if (persona.core_strengths) {
        persona.core_strengths
          .split('|')
          .forEach((trait) => traits.add(trait.trim()));
      }
      if (persona.wants) {
        persona.wants.split('|').forEach((trait) => traits.add(trait.trim()));
      }
      if (persona.is) {
        persona.is.split('|').forEach((trait) => traits.add(trait.trim()));
      }
    });

    return Array.from(traits).map((trait, index) => ({
      id: `trait_${index}`,
      name: trait,
      category: this.categorizeTrait(trait),
      description: trait,
    }));
  }

  private categorizeTrait(trait: string): string {
    if (
      trait.includes('fund') ||
      trait.includes('capital') ||
      trait.includes('invest')
    ) {
      return 'Funding';
    } else if (
      trait.includes('tech') ||
      trait.includes('data') ||
      trait.includes('product')
    ) {
      return 'Technical';
    } else if (
      trait.includes('growth') ||
      trait.includes('market') ||
      trait.includes('customer')
    ) {
      return 'Business';
    } else if (
      trait.includes('legal') ||
      trait.includes('regulatory') ||
      trait.includes('compliance')
    ) {
      return 'Legal';
    }
    return 'General';
  }
}
