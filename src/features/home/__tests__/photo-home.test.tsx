import { router } from 'expo-router';
import { act, fireEvent, renderRouter, screen, waitFor } from 'expo-router/testing-library';

import type { createFakeMediaPorts } from '../../photos/testing/fake-media';

jest.mock('expo-localization', () => ({ getLocales: () => [{ languageCode: 'en' }] }));

// The real layout runs the encrypted startup; tests use the fake device storage instead.
jest.mock('../../../database/bootstrap/start-database', () => {
  const { FakeEncryptedStorage } = jest.requireActual(
    '../../../database/testing/fake-encrypted-storage',
  );
  const { startFakeDatabase } = jest.requireActual('../../../database/testing/start-fake-database');
  return { startDatabase: () => startFakeDatabase(new FakeEncryptedStorage()) };
});

jest.mock('../../../services/ids/random-uuid', () => ({
  randomUUID: () => jest.requireActual('node:crypto').randomUUID(),
}));

let mockMedia: ReturnType<typeof createFakeMediaPorts>;
jest.mock('../../../services/media/device-media', () => ({
  createDeviceMediaPorts: () => {
    const { createFakeMediaPorts } = jest.requireActual('../../photos/testing/fake-media');
    mockMedia = createFakeMediaPorts();
    return mockMedia.ports;
  },
}));

/** A collection with a task and a newer note; `photoOn` names the entry that gets a photo. */
async function homeWith(photoOn: 'Synthetic shelf' | 'Synthetic recipe' | null) {
  await renderRouter('./src/app', { initialUrl: '/' });
  await fireEvent.press(await screen.findByLabelText('Collections'));
  await fireEvent.press(await screen.findByRole('button', { name: 'New collection' }));
  await fireEvent.changeText(await screen.findByLabelText('Name'), 'Synthetic Flat');
  await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
  await screen.findByRole('header', { name: 'Synthetic Flat' });
  for (const [title, category] of [
    ['Synthetic shelf', 'Tasks & Repairs'],
    ['Synthetic recipe', 'General Notes'],
  ]) {
    await fireEvent.press(screen.getByRole('button', { name: 'New entry' }));
    await fireEvent.changeText(await screen.findByLabelText('Title'), title);
    await fireEvent.press(screen.getByRole('radio', { name: category }));
    await fireEvent.press(screen.getByRole('button', { name: 'Save' }));
    await screen.findByRole('header', { name: title });
    if (title === photoOn) {
      mockMedia.intake.queue({ uri: 'a.jpg', byteSize: 1000 });
      await fireEvent.press(screen.getByRole('button', { name: 'Add photos' }));
      await screen.findByRole('button', { name: 'Photo 1 of 1' });
    }
    await act(() => router.back());
  }
  await act(() => router.back());
  await fireEvent.press(screen.getByLabelText('Home'));
  await screen.findByRole('header', { name: 'Recently added' });
}

const headers = () =>
  screen.getAllByRole('header').map((header) => String(header.props.children ?? ''));

describe('photo-led Home (O-083, O-084)', () => {
  it('opens with a band of the newest entries and shows photos in the rows', async () => {
    await homeWith('Synthetic shelf');

    expect(await screen.findAllByTestId('band-photo')).toHaveLength(1);
    expect(await screen.findAllByTestId('entry-photo')).toHaveLength(1);
    const order = headers();
    expect(order.indexOf('Recently added')).toBeLessThan(order.indexOf('Needs attention'));
    // Both entries are in the band; only the open task is listed again below.
    expect(screen.getAllByRole('button', { name: /^Synthetic shelf, / })).toHaveLength(2);
    expect(screen.getAllByRole('button', { name: /^Synthetic recipe, / })).toHaveLength(1);

    await fireEvent.press(screen.getAllByRole('button', { name: /^Synthetic shelf, / })[0]);
    expect(await screen.findByRole('header', { name: 'Synthetic shelf' })).toBeOnTheScreen();
  });

  it('keeps Recently added as a plain section without photos', async () => {
    await homeWith(null);

    expect(screen.queryByTestId('band-photo')).toBeNull();
    const order = headers();
    expect(order.indexOf('Needs attention')).toBeLessThan(order.indexOf('Recently added'));
  });

  it('falls back to the icon when a photo cannot be opened', async () => {
    await homeWith('Synthetic shelf');
    await screen.findAllByTestId('band-photo');
    mockMedia.store.files.clear();

    // Coming back to Home reloads it.
    await fireEvent.press(screen.getByLabelText('Collections'));
    await fireEvent.press(screen.getByLabelText('Home'));

    await waitFor(() => expect(screen.queryByTestId('band-photo')).toBeNull());
    expect(screen.queryByTestId('entry-photo')).toBeNull();
    expect(screen.getAllByRole('button', { name: /^Synthetic shelf, / })).toHaveLength(2);
  });
});
