import { redirect } from "next/navigation";

/** The earlier address of the sign-up page. */
export default function SetupPage() {
  redirect("/signup");
}
