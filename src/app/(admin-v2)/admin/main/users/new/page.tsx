import { UserForm } from "@/components/admin/users/UserForm";

export default function NewUserPage() {
    return (
        <div className="flex-1 p-6">
            <div className="mx-auto max-w-3xl">
                <UserForm mode="create" />
            </div>
        </div>
    );
}
