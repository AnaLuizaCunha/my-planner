'use client';

import { useHealthQuery } from './health-query';
import { StatusScreen, type StatusState } from './status-screen';

export function StatusPage() {
  const { isPending, isError } = useHealthQuery();

  let state: StatusState = 'ok';
  if (isPending) state = 'loading';
  else if (isError) state = 'unreachable';

  return <StatusScreen state={state} />;
}
