'use client';

import { useHealthQuery } from './health-query';
import { StatusScreen, type StatusState } from './status-screen';

export function StatusPage() {
  const { data, isPending, isError } = useHealthQuery();

  let state: StatusState;
  if (isPending) state = 'loading';
  else if (isError) state = 'unreachable';
  else state = data;

  return <StatusScreen state={state} />;
}
