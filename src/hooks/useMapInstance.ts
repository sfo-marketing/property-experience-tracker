import { useEffect, useRef, useState } from 'react';
import mapboxgl from 'mapbox-gl';
import { config } from '../config/env';

export interface MapInstanceOptions {
  style?: string;
  center?: [number, number];
  zoom?: number;
}

/** Options are read once, when the map is first created. */
export function useMapInstance(options: MapInstanceOptions = {}) {
  const optionsRef = useRef(options);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const [map, setMap] = useState<mapboxgl.Map | null>(null);
  const [isInteracting, setIsInteracting] = useState(false);

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    mapboxgl.accessToken = config.mapboxToken;
    const instance = new mapboxgl.Map({
      container: containerRef.current,
      style: optionsRef.current.style ?? config.mapboxStyleUrl,
      center: optionsRef.current.center ?? [config.defaultCenter.lng, config.defaultCenter.lat],
      zoom: optionsRef.current.zoom ?? config.defaultZoom,
      pitch: 0,
      bearing: 0,
      dragRotate: false,
      touchPitch: false,
    });

    const onMoveStart = () => setIsInteracting(true);
    const onMoveEnd = () => setIsInteracting(false);
    instance.on('movestart', onMoveStart);
    instance.on('moveend', onMoveEnd);

    instance.on('load', () => {
      mapRef.current = instance;
      setMap(instance);
    });

    const resizeObserver = new ResizeObserver(() => {
      instance.resize();
    });
    resizeObserver.observe(containerRef.current);

    return () => {
      resizeObserver.disconnect();
      instance.off('movestart', onMoveStart);
      instance.off('moveend', onMoveEnd);
      instance.remove();
      mapRef.current = null;
    };
  }, []);

  return { containerRef, map, isInteracting };
}
