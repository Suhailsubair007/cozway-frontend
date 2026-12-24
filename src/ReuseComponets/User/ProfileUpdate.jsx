import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Field, Form, Formik } from "formik";
import * as Yup from "yup";
import { AlertCircle, Loader2 } from "lucide-react";
import { notify } from "@/lib/notify";
import axiosInstance from "@/config/axiosConfig";
import { setUserDetails } from "@/redux/UserSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AccountSection from "./AccountSection";
import EmptyState from "./EmptyState";
import ProfilePhotoEditor from "./ProfilePhotoEditor";

const validationSchema = Yup.object({
  fullname: Yup.string().trim().required("Enter your name"),
  phone: Yup.string()
    .matches(/^\d{10}$/, "Enter a 10-digit mobile number")
    .required("Enter your mobile number"),
});

function ProfileSkeleton() {
  return (
    <div className="max-w-lg space-y-8" aria-hidden="true">
      <div className="flex items-center gap-5">
        <div className="h-20 w-20 shrink-0 animate-pulse rounded-full bg-muted" />
        <div className="space-y-2">
          <div className="h-4 w-24 animate-pulse rounded bg-muted" />
          <div className="h-9 w-36 animate-pulse rounded-full bg-muted" />
        </div>
      </div>
      <div className="space-y-5 border-t pt-8">
        {[0, 1, 2].map((i) => (
          <div key={i} className="space-y-2">
            <div className="h-4 w-24 animate-pulse rounded bg-muted" />
            <div className="h-11 animate-pulse rounded-md bg-muted" />
          </div>
        ))}
        <div className="h-11 w-36 animate-pulse rounded-full bg-muted" />
      </div>
    </div>
  );
}

export default function ProfileUpdate() {
  const dispatch = useDispatch();
  const userInfo = useSelector((state) => state.user.userInfo);
  const userId = userInfo.id;
  const [profile, setProfile] = useState(null);
  const [status, setStatus] = useState("loading"); // loading | ready | error

  const loadProfile = useCallback(async () => {
    setStatus("loading");
    try {
      const { data } = await axiosInstance.get(`/users/user/${userId}`);
      setProfile({
        fullname: data.user?.name ?? "",
        email: data.user?.email ?? "",
        phone: data.user?.phone ?? "",
      });
      setStatus("ready");
    } catch (error) {
      console.error("Error fetching profile:", error);
      setStatus("error");
    }
  }, [userId]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSubmit = async (values, { resetForm }) => {
    const fullname = values.fullname.trim();
    try {
      const { data } = await axiosInstance.patch(`/users/profile/${userId}`, {
        fullname,
        phone: values.phone,
      });
      const saved = {
        fullname: data.user?.name ?? fullname,
        phone: data.user?.phone ?? values.phone,
      };
      setProfile((current) => ({ ...current, ...saved }));
      // The saved values become the form's new starting point (nothing to save).
      resetForm({ values: saved });
      // The header and menus show the name from the login session.
      if (saved.fullname !== userInfo.name) {
        dispatch(setUserDetails({ ...userInfo, name: saved.fullname }));
      }
      notify.success("Profile updated");
    } catch (error) {
      notify.error(error.response?.data?.message ?? "Couldn't update your profile. Please try again.");
    }
  };

  let content;
  if (status === "loading") {
    content = <ProfileSkeleton />;
  } else if (status === "error") {
    content = (
      <EmptyState
        icon={AlertCircle}
        title="We couldn't load your profile"
        actions={
          <Button variant="outline" className="h-10 rounded-full px-5" onClick={loadProfile}>
            Try again
          </Button>
        }
      >
        Check your connection and try again.
      </EmptyState>
    );
  } else {
    // Mounted once the data is here, so the fields never flash empty.
    content = (
      <div className="max-w-lg space-y-8">
        <ProfilePhotoEditor />
        <Formik
          initialValues={{ fullname: profile.fullname, phone: profile.phone }}
          validationSchema={validationSchema}
          onSubmit={handleSubmit}
        >
          {({ errors, touched, isSubmitting, dirty, setFieldValue }) => (
            <Form noValidate className="space-y-5 border-t pt-8">
              <div className="space-y-2">
                <Label htmlFor="fullname">Full name</Label>
                <Field
                  as={Input}
                  id="fullname"
                  name="fullname"
                  autoComplete="name"
                  className="h-11"
                  aria-invalid={Boolean(errors.fullname && touched.fullname)}
                  aria-describedby={errors.fullname && touched.fullname ? "fullname-error" : undefined}
                />
                {errors.fullname && touched.fullname && (
                  <p id="fullname-error" className="text-sm text-destructive">
                    {errors.fullname}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input id="email" value={profile.email} disabled readOnly className="h-11" />
                <p className="text-xs text-muted-foreground">Your email can&apos;t be changed.</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="phone">Mobile number</Label>
                <Field
                  as={Input}
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  placeholder="10-digit mobile number"
                  className="h-11"
                  onChange={(e) => setFieldValue("phone", e.target.value.replace(/\D/g, ""))}
                  aria-invalid={Boolean(errors.phone && touched.phone)}
                  aria-describedby={errors.phone && touched.phone ? "phone-error" : undefined}
                />
                {errors.phone && touched.phone && (
                  <p id="phone-error" className="text-sm text-destructive">
                    {errors.phone}
                  </p>
                )}
              </div>

              <Button
                type="submit"
                className="h-11 rounded-full px-6"
                disabled={!dirty || isSubmitting}
              >
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}
                {isSubmitting ? "Saving…" : "Save changes"}
              </Button>
            </Form>
          )}
        </Formik>
      </div>
    );
  }

  return (
    <AccountSection title="My profile" description="Your photo, name and mobile number.">
      {content}
    </AccountSection>
  );
}
