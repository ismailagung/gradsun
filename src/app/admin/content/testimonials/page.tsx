import { AdminTestimonialsManager } from "@/modules/testimonials/components/admin-testimonials-manager";
import { TestimonialRepository } from "@/modules/testimonials/repositories/testimonial.repository";
import { GetAllTestimonialsUseCase } from "@/modules/testimonials/use-cases/get-all-testimonials.use-case";

export const dynamic = "force-dynamic";

export default async function AdminContentTestimonialsPage() {
  const repository = new TestimonialRepository();
  const useCase = new GetAllTestimonialsUseCase(repository);
  const testimonials = await useCase.execute();

  return <AdminTestimonialsManager initialTestimonials={testimonials} />;
}
