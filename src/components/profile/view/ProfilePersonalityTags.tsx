import { getTagInfo } from "@/components/profile/constants";

type ProfilePersonalityTagsProps = {
  tags?: string[] | null;
};

export const ProfilePersonalityTags = ({ tags }: ProfilePersonalityTagsProps) => {
  if (!tags || tags.length === 0) return null;

  return (
    <section className="rounded-[24px] bg-card p-5 ring-1 ring-border/70">
      <h2 className="font-display text-lg font-extrabold tracking-[-0.01em] text-foreground">Interests</h2>
      <ul className="mt-3 flex flex-wrap gap-2">
        {tags.map((tag) => {
          const tagInfo = getTagInfo(tag);
          return (
            <li
              key={tag}
              className="inline-flex items-center rounded-full border border-border bg-background px-3 py-1.5 text-sm font-medium text-foreground/85"
            >
              <span aria-hidden="true">{tagInfo?.icon}</span>&nbsp;{tagInfo?.label || tag}
            </li>
          );
        })}
      </ul>
    </section>
  );
};
