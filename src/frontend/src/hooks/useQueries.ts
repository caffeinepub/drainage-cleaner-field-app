import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useActor } from "./useActor";

export function useGetCameraQuality() {
  const { actor, isFetching } = useActor();
  return useQuery<string>({
    queryKey: ["cameraQuality"],
    queryFn: async () => {
      if (!actor) return "high";
      return actor.getCameraQualitySetting();
    },
    enabled: !!actor && !isFetching,
  });
}

export function useUpdateCameraQuality() {
  const { actor } = useActor();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (quality: string) => {
      if (!actor) return;
      return actor.updateCameraQualitySetting(quality);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cameraQuality"] });
    },
  });
}

export function useIsCurrentUserAdmin() {
  const { actor, isFetching } = useActor();
  return useQuery<boolean>({
    queryKey: ["isAdmin"],
    queryFn: async () => {
      if (!actor) return false;
      try {
        return await actor.isCallerAdmin();
      } catch {
        return false;
      }
    },
    enabled: !!actor && !isFetching,
  });
}

export function useGetAllReports() {
  const { actor, isFetching } = useActor();
  return useQuery({
    queryKey: ["allReports"],
    queryFn: async () => {
      if (!actor) return [];
      try {
        return await actor.getAllReports();
      } catch {
        return [];
      }
    },
    enabled: !!actor && !isFetching,
    refetchInterval: 30000,
  });
}
