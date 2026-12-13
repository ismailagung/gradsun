import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/common/components/ui/accordion";
import { type HomeFaqItem, sortHomeFaqItems } from "../schemas/content-settings.schema";

interface HomeFaqSectionProps {
  sectionTag: string;
  sectionTitle: string;
  sectionSubtitle: string;
  items: HomeFaqItem[];
}

/**
 * Editorial FAQ accordion section rendered on the public home page below testimonials.
 */
export function HomeFaqSection({
  sectionTag,
  sectionTitle,
  sectionSubtitle,
  items,
}: HomeFaqSectionProps) {
  const sortedItems = sortHomeFaqItems(items);
  if (sortedItems.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-24 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5 flex flex-col gap-3">
          <span className="text-xs font-semibold uppercase tracking-widest text-primary">
            {sectionTag}
          </span>
          <h2 className="font-serif text-3xl sm:text-4xl text-foreground tracking-tight leading-tight">
            {sectionTitle}
          </h2>
          <p className="text-sm sm:text-base text-muted-foreground leading-relaxed max-w-md">
            {sectionSubtitle}
          </p>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-border bg-card px-5 sm:px-7 py-2 shadow-xs">
          <Accordion type="single" collapsible className="w-full">
            {sortedItems.map((item) => (
              <AccordionItem key={item.id} value={item.id} className="border-border/70">
                <AccordionTrigger className="py-4 text-sm sm:text-base font-medium text-foreground hover:no-underline hover:text-primary gap-4">
                  <span>{item.question}</span>
                </AccordionTrigger>
                <AccordionContent className="pb-4 text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                  {item.answer}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </div>
    </section>
  );
}
