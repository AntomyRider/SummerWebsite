"use client";

import { useId, useRef } from "react";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Modal } from "@/components/ui/modal";
import { Select, type SelectOption } from "@/components/ui/select";
import { getDiscordAvatarUrl, useFormState } from "@/lib/initial";
import type { AdminUserDTO, UserRole } from "@/lib/user";
import { useUserStore } from "@/stores/userStore";
import { toast } from "@/stores/toastStore";

type UserFormState = {
  balance: string;
  role: UserRole;
};

export type UserFormProps = {
  open: boolean;
  user?: AdminUserDTO | null;
  onClose: () => void;
  onSuccess?: () => void;
};

const ROLE_OPTIONS: SelectOption[] = [
  { value: "USER", label: "USER" },
  { value: "ADMIN", label: "ADMIN" },
];

export function UserForm({
  open,
  user = null,
  onClose,
  onSuccess,
}: UserFormProps) {
  const formId = useId();
  const balanceRef = useRef<HTMLInputElement | null>(null);
  const { mutating, updateUser } = useUserStore();

  const { values, error, setError, handleChange, handleValue, handleSubmit } =
    useFormState<UserFormState>({
      balance: user?.balance ?? "0.00",
      role: user?.role ?? "USER",
    });

  const handleClose = () => {
    setError(null);
    onClose();
  };

  const onSubmit = handleSubmit(async (current) => {
    if (!user) return;
    const trimmedBalance = current.balance.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(trimmedBalance)) {
      throw new Error("ยอดเงินต้องเป็นตัวเลขไม่ติดลบ (ทศนิยมไม่เกิน 2 ตำแหน่ง)");
    }

    await updateUser(user.id, {
      balance: trimmedBalance,
      role: current.role,
    });
    toast.success("บันทึกข้อมูลผู้ใช้สำเร็จ", user.username);
    onClose();
    onSuccess?.();
  }, "บันทึกข้อมูลผู้ใช้ไม่สำเร็จ");

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title={user ? `แก้ไขผู้ใช้: ${user.username}` : "แก้ไขผู้ใช้"}
      size="md"
      preventClose={mutating}
      initialFocusRef={balanceRef}
      footer={
        <>
          <Button
            variant="outline"
            size="md"
            disabled={mutating}
            onClick={handleClose}
          >
            ยกเลิก
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            size="sm"
            loading={mutating}
          >
            บันทึกการแก้ไข
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={onSubmit} className="space-y-4">
        {error && (
          <p
            role="alert"
            className="rounded-lg border border-red-500/30 bg-red-950/30 px-3 py-2 text-xs text-red-300"
          >
            {error}
          </p>
        )}

        {user && (
          <div className="flex items-center gap-3 rounded-xl border border-neutral-800 bg-neutral-900/50 p-3">
            <Image
              src={getDiscordAvatarUrl(user.discordId, user.avatar)}
              alt={user.username}
              width={40}
              height={40}
              className="size-10 shrink-0 rounded-full border border-neutral-800 object-cover"
            />
            <div className="min-w-0">
              <p className="truncate text-xs font-medium text-neutral-100">
                {user.username}
              </p>
              <p className="truncate text-xs text-neutral-500">
                Discord ID: {user.discordId}
              </p>
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="user-balance" required>
            ยอดเงินคงเหลือ (บาท)
          </Label>
          <Input
            ref={balanceRef}
            id="user-balance"
            type="text"
            inputMode="decimal"
            required
            value={values.balance}
            onChange={handleChange("balance")}
            placeholder="0.00"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="user-role" required>
            สิทธิ์การใช้งาน
          </Label>
          <Select
            id="user-role"
            ariaLabel="เลือกสิทธิ์การใช้งาน"
            options={ROLE_OPTIONS}
            value={values.role}
            onChange={(val) => handleValue("role")(val as UserRole)}
          />
        </div>
      </form>
    </Modal>
  );
}

export default UserForm;
