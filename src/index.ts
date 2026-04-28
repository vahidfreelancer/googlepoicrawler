#!/usr/bin/env node
import yargs from 'yargs';
import fs from 'fs';
import dotenv from 'dotenv';
import { hideBin } from 'yargs/helpers';
import { Logger } from './utils/logger';
import { POICrawler } from './services/crawler';
import { DirectionsService } from './services/directions';
import { GeometryService } from './services/geometry';
import { PlacesService } from './services/places';
import { DatabaseService } from './database/db';
import type { RouteInput } from './types';

dotenv.config();

const argv = yargs(hideBin(process.argv)).help()
  .options({
    source: { type: 'string', description: 'Source location' },
    destination: { type: 'string', description: 'Destination location' },
    waypoints: { type: 'string', coerce: ((value: string) => value.split(';').map(v => v.trim())), description: 'Waypoints (semicolon-separated)' },
    file: { type: 'string', description: 'Input file path' },
    radius: { type: 'number', default: 200, description: 'Nearby search radius in meters' },
    'sampling-ratio': { type: 'number', default: 0.6, description: 'Sampling interval ratio of radius (0-1)' },
    output: { type: 'string', default: 'results.db', description: 'SQLite Output database file path' },
  }).parseSync();

export function parseInputFromFile (filePath: string): RouteInput {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split('\n');

  const result: RouteInput = {
    source: '',
    destination: '',
    waypoints: []
  };

  for (const line of lines) {
    const [key, value] = line.split('=').map(s => s.trim());
    if (!key || !value) continue;

    if (key === 'source') result.source = value;
    if (key === 'destination') result.destination = value;
    if (key === 'waypoints') result.waypoints = value.split(';').map(v => v.trim());
  }

  return result;
}

export function parseInputFromArgs (args: { source?: string; destination?: string; waypoints?: string[] }): RouteInput {
  return {
    source: args.source as string,
    destination: args.destination as string,
    waypoints: args.waypoints || []
  };
}


function parseCliInput (): RouteInput {
  if (argv.file) {
    return parseInputFromFile(argv.file);
  }

  return parseInputFromArgs(argv);
}

async function main () {
  const input = parseCliInput();

  if (!input.source || !input.destination) {
    throw new Error('Source and destination must be provided');
  }

  if (!process.env.GOOGLE_API_KEY) {
    throw new Error('GOOGLE_API_KEY is missing in environment variables');
  }
  }


  main().catch((err) => {
    Logger.error(err);
    process.exit(1);
  });
