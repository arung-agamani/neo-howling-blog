"use client";

import React from "react";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { AnalyticsPeriod } from "@/hooks/api/useAnalytics";
import { PERIOD_OPTIONS } from "./utils";

interface AnalyticsPeriodSelectorProps {
    value: AnalyticsPeriod;
    onChange: (period: AnalyticsPeriod) => void;
}

export default function AnalyticsPeriodSelector({
    value,
    onChange,
}: AnalyticsPeriodSelectorProps) {
    return (
        <Select
            value={value}
            onValueChange={(next) => onChange(next as AnalyticsPeriod)}
        >
            <SelectTrigger className="w-40" aria-label="Analytics period">
                <SelectValue />
            </SelectTrigger>
            <SelectContent>
                {PERIOD_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                        {option.label}
                    </SelectItem>
                ))}
            </SelectContent>
        </Select>
    );
}
