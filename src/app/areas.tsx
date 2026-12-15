import React from 'react';
import { Redirect } from 'expo-router';

/** Legacy /areas URL redirects cleanly into the new Visit Planner tab. */
export default function LegacyAreasRoute() {
  return <Redirect href="/(tabs)/planner" />;
}
