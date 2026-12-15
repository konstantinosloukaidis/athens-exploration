import type { PlaySessionDetails } from '../models/playSession';
import type { HttpClient } from './client';

export class PlaySessionsApi {
  constructor(private readonly client: HttpClient) {}

  details(sessionId: number): Promise<PlaySessionDetails> {
    return this.client.get(`/api/play-sessions/${sessionId}`);
  }

  selectThread(sessionId: number, threadPosition: number): Promise<PlaySessionDetails> {
    return this.client.request(`/api/play-sessions/${sessionId}/thread`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ threadPosition }),
    }).then((response) => response.json());
  }

  verifyArrival(
    sessionId: number,
    locationId: number,
    latitude: number,
    longitude: number,
    accuracyMeters: number,
    timestamp: number,
  ): Promise<PlaySessionDetails> {
    return this.client.request(`/api/play-sessions/${sessionId}/arrivals`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        locationId,
        latitude,
        longitude,
        accuracyMeters,
        timestamp,
      }),
    }).then((response) => response.json());
  }

  answerFollowUp(sessionId: number, questionId: number, optionPosition: number): Promise<PlaySessionDetails> {
    return this.client.request(`/api/play-sessions/${sessionId}/answers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ questionId, optionPosition }),
    }).then((response) => response.json());
  }

  finish(sessionId: number): Promise<PlaySessionDetails> {
    return this.client.request(`/api/play-sessions/${sessionId}/finish`, {
      method: 'POST',
    }).then((response) => response.json());
  }

  takeover(sessionId: number): Promise<PlaySessionDetails> {
    return this.client.request(`/api/play-sessions/${sessionId}/takeover`, {
      method: 'POST',
    }).then((response) => response.json());
  }
}
