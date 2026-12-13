import type { IContentRepository } from "../repositories/content.repository";
import { type HomeCms, type HomeCmsInput, homeCmsSchema } from "../schemas/content-settings.schema";

export class UpdateHomeContentUseCase {
  constructor(private readonly repository: IContentRepository) {}

  async execute(input: HomeCmsInput): Promise<HomeCms> {
    const validated = homeCmsSchema.parse(input);
    const current = await this.repository.getContentSettings();
    const updated = await this.repository.updateContentSettings({
      ...current,
      home: validated,
    });
    return updated.home;
  }
}
