import { setActiveAccountScope } from "@/store/account-storage";
import { useCommerceStore } from "@/store/commerce-store";
import { useDesignStore } from "@/store/design-store";

export async function hydrateAccountData(userId: string | null): Promise<void> {
  setActiveAccountScope(null);
  useCommerceStore.getState().resetAccountData();
  useDesignStore.getState().resetAccountData();
  setActiveAccountScope(userId ?? "guest");

  await Promise.all([
    useCommerceStore.persist.rehydrate(),
    useDesignStore.persist.rehydrate(),
  ]);
}
