import { useState } from 'react';
import { useRouter } from 'expo-router';
import { change } from '../../../src/api/issues';
import { Action, Heading, Page } from '../../../src/design/ui';
import { Feedback, useTask } from '../../../src/features/common';
import {
  Photos,
  Progress,
  usePhotoUpload,
  type LocalPhoto,
} from '../../../src/features/photos';
import { useCase } from '../../../src/features/useCase';
export default function Evidence() {
  const { id, refresh } = useCase();
  const [photos, setPhotos] = useState<LocalPhoto[]>([]);
  const { progress, uploadPhotos } = usePhotoUpload();
  const task = useTask();
  const router = useRouter();

  return (
    <Page>
      <Heading
        label="COLLECTIVE EVIDENCE"
        title="Add photographs"
        description="Choose recent photographs of this issue."
      />
      <Photos value={photos} onChange={setPhotos} disabled={task.busy} />
      <Action
        label="Contribute evidence"
        disabled={!photos.length || task.busy}
        onPress={() =>
          task.run(async () => {
            await change(id, 'evidence', {
              photos: await uploadPhotos(photos),
            });
            await refresh();
            router.back();
          })
        }
      />
      {task.busy && <Progress message={progress} />}
      <Feedback {...task} />
    </Page>
  );
}
