"use client";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from "@/components/ui/card";
import ConfigManagement from "@/components/admin/settings/ConfigManagement";
import UploadSettings from "@/components/admin/settings/UploadSettings";
import ThemeSettings from "@/components/admin/settings/ThemeSettings";
import GallerySettings from "@/components/admin/settings/GallerySettings";

// Tabs stay mounted (hidden when inactive) so unsaved edits survive switching tabs.
const TAB_CONTENT_CLASS = "space-y-4 data-[state=inactive]:hidden";

export default function SettingsPage() {
    return (
        <div className="flex-1 space-y-6 p-6">
            <div>
                <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
                <p className="text-muted-foreground">
                    Manage your application settings and configuration.
                </p>
            </div>

            <Tabs defaultValue="config" className="space-y-4">
                <div className="max-w-full overflow-x-auto">
                    <TabsList className="w-max">
                        <TabsTrigger value="config">Configuration</TabsTrigger>
                        <TabsTrigger value="uploads">Editor Uploads</TabsTrigger>
                        <TabsTrigger value="sharex">ShareX Uploads</TabsTrigger>
                        <TabsTrigger value="appearance">Appearance</TabsTrigger>
                        <TabsTrigger value="gallery">Gallery</TabsTrigger>
                        <TabsTrigger value="general" disabled>
                            General Settings
                        </TabsTrigger>
                        <TabsTrigger value="security" disabled>
                            Security
                        </TabsTrigger>
                    </TabsList>
                </div>

                <TabsContent value="config" forceMount className={TAB_CONTENT_CLASS}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Configuration Management</CardTitle>
                            <CardDescription>
                                View and manage application configuration
                                settings. These are key-value pairs that control
                                various aspects of your application.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ConfigManagement />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="uploads" forceMount className={TAB_CONTENT_CLASS}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Editor Paste/Drop Uploads</CardTitle>
                            <CardDescription>
                                Storage folder, limits, and image processing
                                for images pasted or dropped into the v2 editor.
                                Values without an override use the
                                env-overridable defaults.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <UploadSettings />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="sharex" forceMount className={TAB_CONTENT_CLASS}>
                    <Card>
                        <CardHeader>
                            <CardTitle>ShareX Uploads</CardTitle>
                            <CardDescription>
                                Storage folder, limits, and image processing
                                for files uploaded through the ShareX custom
                                uploader. Create a ShareX key under API Keys.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <UploadSettings profile="sharex" />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="appearance" forceMount className={TAB_CONTENT_CLASS}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Appearance</CardTitle>
                            <CardDescription>
                                Colours for the admin UI, stored as shadcn CSS
                                variables. Changes apply to light and dark mode
                                separately and take effect as soon as they are
                                saved.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <ThemeSettings />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="gallery" forceMount className={TAB_CONTENT_CLASS}>
                    <Card>
                        <CardHeader>
                            <CardTitle>Gallery</CardTitle>
                            <CardDescription>
                                Control the visual appearance of the public
                                gallery page.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <GallerySettings />
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="general" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>General Settings</CardTitle>
                            <CardDescription>
                                Configure general application settings.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">
                                Coming soon...
                            </p>
                        </CardContent>
                    </Card>
                </TabsContent>

                <TabsContent value="security" className="space-y-4">
                    <Card>
                        <CardHeader>
                            <CardTitle>Security Settings</CardTitle>
                            <CardDescription>
                                Manage security and authentication settings.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <p className="text-muted-foreground">
                                Coming soon...
                            </p>
                        </CardContent>
                    </Card>
                </TabsContent>
            </Tabs>
        </div>
    );
}
