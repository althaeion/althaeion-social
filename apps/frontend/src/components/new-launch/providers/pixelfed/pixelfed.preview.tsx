'use client';

// ALTHAEION (18/12) — apercu Pixelfed, porte de PostPreviewPixelfed.vue de Mixpost (inovector/mixpost, AGPL-3.0-or-later) :
// en-tete (avatar + nom), galerie des medias (Pixelfed exige au moins une photo ou video), invite quand il n y en a pas,
// puis la legende (2 000 caracteres au plus, le surplus est marque comme coupe).
import { useIntegration } from '@gitroom/frontend/components/launches/helpers/use.integration';
import { useMediaDirectory } from '@gitroom/react/helpers/use.media.directory';
import { stripHtmlValidation } from '@gitroom/helpers/utils/strip.html.validation';
import { textSlicer } from '@gitroom/helpers/utils/count.length';
import { FC } from 'react';
import { VideoOrImage } from '@gitroom/react/helpers/video.or.image';
import { SliderComponent } from '@gitroom/frontend/components/third-parties/slider.component';

export const PixelfedPreview: FC<{ maximumCharacters?: number }> = (props) => {
  const { value: topValue, integration } = useIntegration();
  const mediaDir = useMediaDirectory();
  const first = topValue?.[0];
  const texte = stripHtmlValidation('normal', first?.content || '', true);
  const { start, end } = textSlicer(
    integration?.identifier || 'pixelfed',
    props.maximumCharacters || 2000,
    texte
  );
  const images = first?.image || [];
  const echapper = (s: string) =>
    s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const legende =
    echapper(texte.slice(start, end)) +
    (texte.length > end
      ? `<mark class="bg-red-500" data-tooltip-id="tooltip" data-tooltip-content="This text will be cropped">${echapper(
          texte.slice(end)
        )}</mark>`
      : '');

  return (
    <div className="flex flex-col w-full rounded-[12px] border border-newBorder bg-newBgColorInner overflow-hidden">
      <div className="flex gap-[10px] items-center px-[14px] py-[10px]">
        <img
          src={integration?.picture || '/no-picture.jpg'}
          alt=""
          className="rounded-full w-[32px] h-[32px] object-cover"
        />
        <div className="flex flex-col leading-[16px]">
          <div className="text-[14px] font-[600]">{integration?.name}</div>
          {!!integration?.display && (
            <div className="text-[12px] text-textItemBlur">@{integration.display}</div>
          )}
        </div>
      </div>
      {images.length ? (
        <SliderComponent
          className="h-[420px] overflow-hidden"
          list={images.map((image: any, index: number) => (
            <a
              key={`pixelfed_${index}`}
              className="flex-1"
              href={mediaDir.set(image.path)}
              target="_blank"
              rel="noreferrer"
            >
              <VideoOrImage autoplay={true} src={mediaDir.set(image.path)} />
            </a>
          ))}
        />
      ) : (
        <div className="h-[260px] flex items-center justify-center bg-newBgLineColor text-[14px] text-textItemBlur">
          Add a photo or a video
        </div>
      )}
      <div
        className="px-[14px] py-[12px] text-[14px] whitespace-pre-wrap break-words"
        dangerouslySetInnerHTML={{
          __html: `<strong class="font-[600]">${echapper(integration?.name || '')}</strong> ${legende}`,
        }}
      />
    </div>
  );
};
