"use client";

import { FaqAndOrbitSection } from "@/components/landing/FaqAndOrbitSection";
import { FeatureBentoSection } from "@/components/landing/FeatureBentoSection";
import { MetricsAndMatrixSection } from "@/components/landing/MetricsAndMatrixSection";
import { VertexBlackFooter } from "@/components/landing/VertexBlackFooter";
import { SectionDivider } from "@/components/VertexPrimitives";
import type { PresetSample } from "@/lib/presets";

/** Composes all downstream Vertex architectural sections mapped to Threefold features. */
export function VertexLandingSections({
  presets,
  onSelectPreset,
  onPlanClick,
}: {
  presets: PresetSample[];
  onSelectPreset: (preset: PresetSample) => void;
  onPlanClick: () => void;
}) {
  return (
    <>
      <SectionDivider />
      <FeatureBentoSection onPlanClick={onPlanClick} />
      <SectionDivider />
      <MetricsAndMatrixSection presets={presets} onSelectPreset={onSelectPreset} />
      <SectionDivider />
      <FaqAndOrbitSection onPlanClick={onPlanClick} />
    </>
  );
}

export { VertexBlackFooter };
