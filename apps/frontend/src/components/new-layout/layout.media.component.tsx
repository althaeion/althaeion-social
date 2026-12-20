'use client';

// ALTHAEION (20/12) — la page Media mise en page comme la Media Library de Mixpost : bandeau, puis la bibliotheque dans un
// panneau. La bibliotheque elle-meme (MediaBox) est la meme que dans l editeur de publication.
import { MediaBox } from '@gitroom/frontend/components/media/media.component';
import { MixpostPage, Panel } from '@gitroom/frontend/components/mixpost/mixpost.kit';

export const MediaLayoutComponent = () => {
  return (
    <MixpostPage description="Every image and video you upload, ready to add to a post. Upload here or straight from the editor." large>
      <Panel title="Media Library">
        <MediaBox setMedia={() => {}} closeModal={() => {}} standalone={true} />
      </Panel>
    </MixpostPage>
  );
};
