'use client';

import { SpatialMark } from '@/components/ui/spatial-mark';
import type { VoicePhase } from './use-voice-assistant';
import { AssistantPetAvatar } from './assistant-pet-avatar';

export function AssistantPet({
  phase,
  audioLevel = 0,
}: {
  phase: VoicePhase;
  audioLevel?: number;
}) {
  return (
    <SpatialMark size={144} className="assistant-pet" phase={phase} audioLevel={audioLevel}>
      <AssistantPetAvatar phase={phase} size={144} level={audioLevel} />
    </SpatialMark>
  );
}
