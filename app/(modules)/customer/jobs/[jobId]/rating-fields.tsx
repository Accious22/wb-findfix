"use client";

import { useState } from "react";
import { StarIcon } from "@/components/ui";
import { MAX_REVIEW_COMMENT } from "@/lib/job-completion";

const STAR_LABEL = ["Poor", "Fair", "Good", "Very good", "Excellent"] as const;

type Props = {
  legend: string;
  stars: number;
  comment: string;
  onStars: (stars: number) => void;
  onComment: (comment: string) => void;
};

/** Star picker (a radio group, so arrow keys work) and an optional comment. */
export function RatingFields({ legend, stars, comment, onStars, onComment }: Props) {
  const [hover, setHover] = useState(0);
  const shown = hover || stars;

  return (
    <div className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">{legend}</legend>
        <div className="flex flex-wrap items-center gap-x-3">
          <div className="-ml-1.5 flex" onMouseLeave={() => setHover(0)}>
            {STAR_LABEL.map((label, index) => {
              const value = index + 1;
              return (
                <label
                  key={label}
                  onMouseEnter={() => setHover(value)}
                  className="flex size-11 cursor-pointer items-center justify-center rounded-lg has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-blue-600"
                >
                  <input
                    type="radio"
                    name="stars"
                    value={value}
                    checked={stars === value}
                    onChange={() => onStars(value)}
                    className="sr-only"
                  />
                  <span className="sr-only">
                    {value} {value === 1 ? "star" : "stars"}, {label}
                  </span>
                  <StarIcon filled={value <= shown} className="size-8" />
                </label>
              );
            })}
          </div>
          <span aria-hidden="true" className="text-sm text-gray-600 dark:text-gray-400">
            {shown > 0 ? STAR_LABEL[shown - 1] : "Tap a star"}
          </span>
        </div>
      </fieldset>

      {stars > 0 && (
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Comment (optional)</span>
          <textarea
            name="comment"
            rows={3}
            maxLength={MAX_REVIEW_COMMENT}
            value={comment}
            onChange={(e) => onComment(e.target.value)}
            placeholder="What went well, or what could be better?"
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base focus:outline-2 focus:outline-blue-600 sm:text-sm dark:border-gray-700 dark:bg-gray-950"
          />
          <span className="text-xs text-gray-500 dark:text-gray-400">
            Shown on the technician&apos;s profile without your name.
          </span>
        </label>
      )}
    </div>
  );
}
