/** The work area: the video in the browser's own player, the clip as a two-thumb slider, and buttons to cut at the playhead. */
import { Button, I18nProvider, Label, Slider, SliderThumb, SliderTrack } from 'react-aria-components';
import type { Messages } from './i18n/en';
import { fromSlider, sliderStep } from './logic';

export interface Clip {
  readonly id: string;
  readonly duration: number;
  readonly start: number;
  readonly end: number;
}

export function ClipSlider(p: { clip: Clip; t: Messages; tag: string; onChange: (start: number, end: number, seek: number) => void }) {
  const { clip } = p;
  return (
    <I18nProvider locale={p.tag}>
      <Slider
        className="field trim-range"
        value={[clip.start, clip.end]}
        minValue={0}
        maxValue={clip.duration}
        step={sliderStep(clip.duration)}
        formatOptions={{ style: 'unit', unit: 'second', maximumFractionDigits: 2 }}
        onChange={(v) => {
          const r = fromSlider([clip.start, clip.end], v, clip.duration);
          p.onChange(r.start, r.end, r.seek);
        }}
      >
        <Label className="field-label">{p.t.range}</Label>
        <SliderTrack className="slider-track">
          {({ state }) => (
            <>
              <div
                className="slider-fill"
                style={{
                  insetInlineStart: `${state.getThumbPercent(0) * 100}%`,
                  inlineSize: `${(state.getThumbPercent(1) - state.getThumbPercent(0)) * 100}%`,
                }}
              />
              <SliderThumb index={0} className="slider-thumb" aria-label={p.t.start} />
              <SliderThumb index={1} className="slider-thumb" aria-label={p.t.end} />
            </>
          )}
        </SliderTrack>
      </Slider>
    </I18nProvider>
  );
}

/** "Start here" / "End here": the player's current position becomes the clip's start or end. */
export function PlayheadButtons(p: { t: Messages; video: HTMLVideoElement | null; onStart: (at: number) => void; onEnd: (at: number) => void }) {
  const at = () => p.video?.currentTime ?? 0;
  return (
    <div className="actions trim-at">
      <Button className="btn btn-sm" onPress={() => p.onStart(at())}>
        {p.t.setStart}
      </Button>
      <Button className="btn btn-sm" onPress={() => p.onEnd(at())}>
        {p.t.setEnd}
      </Button>
    </div>
  );
}

/** Shows the frame at `at` (a moved slider thumb or a typed time). */
export function seek(video: HTMLVideoElement | null, at: number) {
  if (video && Number.isFinite(at)) video.currentTime = at;
}
